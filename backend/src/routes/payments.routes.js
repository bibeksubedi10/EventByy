
import crypto from 'crypto'
import { Router } from 'express'
import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { prisma } from '../lib/prisma.js'
import { serializeBooking, toDbEventStatus } from '../lib/serialize.js'
import { requireAuth } from '../middleware/auth.js'
import {
  generateEsewaSignature,
  buildEsewaSignatureMessage,
  verifyEsewaCallback,
  decodeEsewaCallback,
  checkEsewaTransactionStatus,
} from '../utils/esewa.js'
import { confirmPaidBooking, isVerifiedComplete, PAYMENT_WINDOW_MINUTES } from '../services/paymentService.js'

const router = wrapAsyncRoutes(Router())

const BOOKING_INCLUDE = {
  event: {
    include: {
      organizer: { select: { id: true, name: true, avatar: true } },
      category: true,
    },
  },
  tickets: true,
}

function randomBookingId() {
  return `EVB-${crypto.randomInt(100000, 999999)}`
}

function getBackendUrl() {
  const port = process.env.PORT || 5000

  return (
    process.env.API_BASE_URL || `http://localhost:${port}`
  ).replace(/\/$/, '')
}

function getFrontendUrl() {
  return (
    process.env.CLIENT_URL || 'http://localhost:5173'
  ).replace(/\/$/, '')
}

function redirectToFrontend(res, path) {
  return res.redirect(302, `${getFrontendUrl()}${path}`)
}

// Normalize eSewa amounts safely.
// Supports values such as 1000, 1000.0 and "1,000.0".
function normalizeEsewaAmount(value) {
  if (value === undefined || value === null) {
    return null
  }

  const rawAmount = String(value).trim()

  if (
    !rawAmount ||
    !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(rawAmount)
  ) {
    return null
  }

  const numericAmount = Number(rawAmount.replace(/,/g, ''))

  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    return null
  }

  return numericAmount.toFixed(2)
}

// POST /api/payments/esewa/initiate
// Reserve seats and return the signed eSewa payment form.
router.post('/esewa/initiate', requireAuth, async (req, res) => {
  const { eventId, quantity = 1 } = req.body

  const qty = Number(quantity)
  const numericEventId = Number(eventId)

  if (
    !Number.isInteger(numericEventId) ||
    numericEventId <= 0 ||
    !Number.isInteger(qty) ||
    qty < 1 ||
    qty > 8
  ) {
    return res.status(400).json({
      success: false,
      message: 'A valid event ID and quantity between 1 and 8 are required.',
    })
  }

  if (
    !process.env.ESEWA_SECRET_KEY ||
    !process.env.ESEWA_MERCHANT_CODE ||
    !process.env.ESEWA_PAYMENT_URL ||
    !process.env.ESEWA_STATUS_URL ||
    !process.env.API_BASE_URL
  ) {
    return res.status(500).json({
      success: false,
      message: 'eSewa payment configuration is incomplete.',
    })
  }

  const openReservations = await prisma.booking.count({
    where: {
      userId: req.user.id,
      status: 'PENDING',
      createdAt: { gte: new Date(Date.now() - PAYMENT_WINDOW_MINUTES * 60 * 1000) },
    },
  })
  if (openReservations >= 3) {
    return res.status(429).json({
      success: false,
      message: 'You have several unpaid reservations. Complete or wait for them to expire before booking more.',
    })
  }

  let booking

  for (let attempt = 0; attempt < 3 && !booking; attempt++) {
    try {
      booking = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: numericEventId },
        })

        if (!event) {
          const error = new Error('Event not found.')
          error.status = 404
          throw error
        }

        if (!['UPCOMING', 'ONGOING'].includes(event.status)) {
          const error = new Error('This event is not open for booking.')
          error.status = 409
          throw error
        }

        const totalAmount = Number(event.ticketPrice) * qty

        if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
          const error = new Error('This event does not require an eSewa payment.')
          error.status = 400
          throw error
        }

        const reservation = await tx.event.updateMany({
          where: {
            id: event.id,
            availableSeats: { gte: qty },
            status: { in: ['UPCOMING', 'ONGOING'] },
          },
          data: {
            availableSeats: { decrement: qty },
          },
        })

        if (reservation.count !== 1) {
          const error = new Error('Not enough seats available.')
          error.status = 409
          throw error
        }

        const remaining = await tx.event.findUnique({
          where: { id: event.id },
          select: { availableSeats: true },
        })

        if (remaining.availableSeats === 0) {
          await tx.event.update({
            where: { id: event.id },
            data: { status: toDbEventStatus('sold-out') },
          })
        }

        return tx.booking.create({
          data: {
            bookingId: randomBookingId(),
            eventId: event.id,
            userId: req.user.id,
            quantity: qty,
            totalAmount,
            status: 'PENDING',
            transactionUuid: crypto.randomUUID(),
            paymentMethod: 'esewa',
          },
        })
      })
    } catch (error) {
      if (error.code === 'P2002' && attempt < 2) {
        continue
      }

      if (error.status) {
        return res.status(error.status).json({
          success: false,
          message: error.message,
        })
      }

      throw error
    }
  }

  if (!booking) {
    return res.status(500).json({
      success: false,
      message: 'Could not create a unique booking. Please try again.',
    })
  }

  const amount = Number(booking.totalAmount).toFixed(2)
  const productCode = process.env.ESEWA_MERCHANT_CODE
  const backendUrl = getBackendUrl()

  const paymentData = {
    amount,
    tax_amount: '0',
    total_amount: amount,
    transaction_uuid: booking.transactionUuid,
    product_code: productCode,
    product_service_charge: '0',
    product_delivery_charge: '0',
    success_url: `${backendUrl}/api/payments/esewa/success`,
    failure_url: `${backendUrl}/api/payments/esewa/failure?transaction_uuid=${encodeURIComponent(booking.transactionUuid)}`,
    signed_field_names: 'total_amount,transaction_uuid,product_code',
  }

  // Sign exactly the fields declared in signed_field_names, in the same order.
  paymentData.signature = generateEsewaSignature(
    buildEsewaSignatureMessage(paymentData, paymentData.signed_field_names)
  )

  // Register the transaction with eSewa server-side and send the browser to
  // our local checkout bridge (eSewa's own UAT SPA host has a dead API and
  // bounces users to the production homepage). Falls back to a direct browser
  // POST if the pre-post fails.
  let checkoutUrl = process.env.ESEWA_PAYMENT_URL
  try {
    const formResponse = await fetch(process.env.ESEWA_PAYMENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(paymentData).toString(),
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    })
    const location = formResponse.headers.get('location')
    if (formResponse.status >= 300 && formResponse.status < 400 && location) {
      const bookingId = new URL(location).searchParams.get('bookingId')
      if (bookingId) {
        checkoutUrl = `${backendUrl}/epay?bookingId=${encodeURIComponent(bookingId)}`
      }
    }
  } catch (error) {
    console.error('[payments] eSewa form pre-post failed, using direct browser POST:', error.message)
  }

  const updatedEvent = await prisma.event.findUnique({
    where: { id: numericEventId },
    select: { availableSeats: true },
  })

  req.app.get('io')?.emit('seats:update', {
    eventId: numericEventId,
    availableSeats: updatedEvent.availableSeats,
  })

  return res.status(201).json({
    success: true,
    data: {
      bookingId: booking.bookingId,
      transactionUuid: booking.transactionUuid,
      paymentUrl: checkoutUrl,
      paymentData,
    },
  })
})

// GET /api/payments/esewa/success
// Verify the signed callback and independently check the transaction with eSewa.
router.get('/esewa/success', async (req, res) => {
  let booking

  try {
    const callback = decodeEsewaCallback(req.query.data)

    const requiredSignedFields = [
      'total_amount',
      'transaction_uuid',
      'product_code',
    ]

    const signedNames = String(callback.signed_field_names || '')
      .split(',')
      .map((name) => name.trim())

    if (
      !requiredSignedFields.every((name) => signedNames.includes(name)) ||
      !verifyEsewaCallback(callback) ||
      callback.status !== 'COMPLETE' ||
      callback.product_code !== process.env.ESEWA_MERCHANT_CODE
    ) {
      throw new Error('The eSewa callback could not be verified.')
    }

    booking = await prisma.booking.findUnique({
      where: { transactionUuid: callback.transaction_uuid },
      include: BOOKING_INCLUDE,
    })

    if (!booking) {
      throw new Error('The matching booking was not found.')
    }

    const expectedAmount = normalizeEsewaAmount(booking.totalAmount)
    const callbackAmount = normalizeEsewaAmount(callback.total_amount)

    if (
      !expectedAmount ||
      !callbackAmount ||
      callbackAmount !== expectedAmount
    ) {
      throw new Error('The callback payment amount does not match the booking.')
    }

    // A repeated callback for an already confirmed booking
    // must not create tickets again.
    if (booking.status === 'CONFIRMED') {
      return redirectToFrontend(
        res,
        `/events/${booking.eventId}/payment-success?bookingId=${encodeURIComponent(booking.bookingId)}`
      )
    }

    if (booking.status !== 'PENDING') {
      if (booking.status === 'CANCELLED') {
        console.error(`[payments] LATE PAYMENT on released booking ${booking.bookingId} (${callback.transaction_uuid}): verify with eSewa and refund/re-issue manually.`)
      }
      throw new Error('This booking is no longer pending.')
    }

    // Independently verify the transaction directly with eSewa.
    const statusResult = await checkEsewaTransactionStatus({
      transactionUuid: booking.transactionUuid,
      totalAmount: expectedAmount,
    })

    if (!isVerifiedComplete(statusResult, booking)) {
      throw new Error('eSewa has not confirmed this transaction.')
    }

    const paymentReference =
      statusResult.ref_id || callback.transaction_code || null

    // Confirms exactly once (tickets + notification in one transaction);
    // shared with the background reconciler so both paths behave identically.
    const confirmed = await confirmPaidBooking(booking, paymentReference)

    if (confirmed.status !== 'CONFIRMED') {
      throw new Error('The booking could not be confirmed.')
    }

    const seatsNow = await prisma.event.findUnique({
      where: { id: booking.eventId },
      select: { availableSeats: true },
    })
    req.app.get('io')?.emit('seats:update', {
      eventId: booking.eventId,
      availableSeats: seatsNow.availableSeats,
    })

    return redirectToFrontend(
      res,
      `/events/${booking.eventId}/payment-success?bookingId=${encodeURIComponent(booking.bookingId)}`
    )
  } catch (error) {
    console.error('eSewa callback verification failed:', error.message)

    if (booking) {
      return redirectToFrontend(
        res,
        `/events/${booking.eventId}/payment-failed?bookingId=${encodeURIComponent(booking.bookingId)}&status=pending`
      )
    }

    return redirectToFrontend(
      res,
      '/app/bookings?payment=pending'
    )
  }
})

// GET /api/payments/esewa/failure
// Do not release seats based only on a browser failure redirect.
// The transaction may still be processing at eSewa.
router.get('/esewa/failure', async (req, res) => {
  const transactionUuid = String(req.query.transaction_uuid || '')

  const booking = transactionUuid
    ? await prisma.booking.findUnique({
        where: { transactionUuid },
        select: {
          bookingId: true,
          eventId: true,
        },
      })
    : null

  if (!booking) {
    return redirectToFrontend(
      res,
      '/app/bookings?payment=pending'
    )
  }

  return redirectToFrontend(
    res,
    `/events/${booking.eventId}/payment-failed?bookingId=${encodeURIComponent(booking.bookingId)}&status=pending`
  )
})

export default router
