import { prisma } from '../lib/prisma.js'
import { toDbEventStatus } from '../lib/serialize.js'
import { checkEsewaTransactionStatus } from '../utils/esewa.js'
import { generateTicketQr, newTicketUid } from '../utils/qr.js'

export const PAYMENT_WINDOW_MINUTES = Math.max(5, Number(process.env.PAYMENT_WINDOW_MINUTES) || 15)
const RECONCILE_INTERVAL_MS = 60 * 1000
const BATCH_SIZE = 25

export const BOOKING_INCLUDE = {
  event: { include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true } },
  tickets: true,
}

export function normalizeAmount(value) {
  if (value === undefined || value === null) return null
  const raw = String(value).trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw)) return null
  const n = Number(raw.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n.toFixed(2) : null
}

// True only if eSewa's status response proves this exact booking was paid in full.
export function isVerifiedComplete(statusResult, booking) {
  const expected = normalizeAmount(booking.totalAmount)
  return Boolean(
    statusResult &&
    statusResult.status === 'COMPLETE' &&
    statusResult.product_code === process.env.ESEWA_MERCHANT_CODE &&
    statusResult.transaction_uuid === booking.transactionUuid &&
    expected && normalizeAmount(statusResult.total_amount) === expected
  )
}

// Confirm a PENDING booking exactly once (tickets + notification in the same transaction).
// Safe to call from the browser callback AND the reconciler concurrently: only the call
// whose conditional update flips PENDING -> CONFIRMED creates tickets.
export async function confirmPaidBooking(booking, paymentReference) {
  const confirmed = await prisma.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({
      where: { id: booking.id, status: 'PENDING', transactionUuid: booking.transactionUuid },
      data: { status: 'CONFIRMED', paymentReference },
    })
    if (changed.count === 1) {
      await tx.ticket.createMany({
        data: Array.from({ length: booking.quantity }, (_, i) => ({
          bookingId: booking.id,
          ticketUid: newTicketUid(booking.eventId, booking.bookingId, i),
          isUsed: false,
        })),
      })
      await tx.notification.create({
        data: {
          userId: booking.userId,
          message: `Your booking for "${booking.event.title}" is confirmed! Your QR ticket is ready.`,
          type: 'success',
        },
      })
    }
    return tx.booking.findUnique({ where: { id: booking.id }, include: BOOKING_INCLUDE })
  })

  for (const ticket of confirmed.tickets) {
    if (ticket.qrCodePath) continue
    try {
      const qrCodePath = await generateTicketQr(ticket.ticketUid)
      await prisma.ticket.update({ where: { id: ticket.id }, data: { qrCodePath } })
    } catch (error) {
      console.error('Ticket QR generation failed:', error.message)
    }
  }
  return confirmed
}

// Release the reserved seats of a PENDING booking exactly once.
// The conditional update guarantees two cleanup runs can never both restore the seats.
async function releaseExpiredBooking(booking, io) {
  const released = await prisma.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({
      where: { id: booking.id, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
    if (changed.count !== 1) return false
    await tx.event.update({ where: { id: booking.eventId }, data: { availableSeats: { increment: booking.quantity } } })
    const event = await tx.event.findUnique({ where: { id: booking.eventId } })
    if (event?.status === 'SOLD_OUT' && event.availableSeats > 0) {
      await tx.event.update({ where: { id: event.id }, data: { status: toDbEventStatus('upcoming') } })
    }
    await tx.notification.create({
      data: { userId: booking.userId, message: `Your payment for "${booking.event.title}" was not completed, so the reserved seats were released.`, type: 'warning' },
    })
    return true
  })
  if (released) {
    const ev = await prisma.event.findUnique({ where: { id: booking.eventId }, select: { availableSeats: true } })
    io?.emit('seats:update', { eventId: booking.eventId, availableSeats: ev.availableSeats })
  }
  return released
}

let running = false

// Look at eSewa-pending bookings older than the payment window and settle them:
//   COMPLETE            -> confirm (covers a missed browser callback)
//   NOT_FOUND/CANCELED  -> definitively unpaid, release seats
//   PENDING             -> the eSewa checkout session (~15 min) expired unpaid; release seats
//   anything else / any error (AMBIGUOUS, timeout, HTTP error) -> leave pending, retry next run
export async function reconcilePendingPayments(io) {
  if (running) return { skipped: true }
  if (!process.env.ESEWA_STATUS_URL || !process.env.ESEWA_MERCHANT_CODE) return { skipped: true }
  running = true
  const summary = { confirmed: 0, released: 0, kept: 0 }
  try {
    const cutoff = new Date(Date.now() - PAYMENT_WINDOW_MINUTES * 60 * 1000)
    const stale = await prisma.booking.findMany({
      where: { status: 'PENDING', paymentMethod: 'esewa', transactionUuid: { not: null }, createdAt: { lt: cutoff } },
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: 'asc' },
      take: BATCH_SIZE,
    })
    for (const booking of stale) {
      try {
        const result = await checkEsewaTransactionStatus({
          transactionUuid: booking.transactionUuid,
          totalAmount: normalizeAmount(booking.totalAmount),
        })
        if (isVerifiedComplete(result, booking)) {
          await confirmPaidBooking(booking, result.ref_id || null)
          const ev = await prisma.event.findUnique({ where: { id: booking.eventId }, select: { availableSeats: true } })
          io?.emit('seats:update', { eventId: booking.eventId, availableSeats: ev.availableSeats })
          summary.confirmed++
          console.log(`[reconcile] ${booking.bookingId}: payment confirmed by eSewa status check`)
        } else if (result && ['NOT_FOUND', 'CANCELED', 'PENDING'].includes(result.status)) {
          if (await releaseExpiredBooking(booking, io)) {
            summary.released++
            console.log(`[reconcile] ${booking.bookingId}: eSewa reports ${result.status}; seats released`)
          }
        } else {
          summary.kept++
          console.log(`[reconcile] ${booking.bookingId}: eSewa status "${result?.status}" is not final; keeping pending`)
        }
      } catch (error) {
        summary.kept++
        console.error(`[reconcile] ${booking.bookingId}: status check failed (${error.message}); will retry`)
      }
    }
  } finally {
    running = false
  }
  return summary
}

export function startReconciliationJob(io) {
  const timer = setInterval(() => {
    reconcilePendingPayments(io).catch((e) => console.error('[reconcile] run failed:', e.message))
  }, RECONCILE_INTERVAL_MS)
  timer.unref()
  console.log(`💳 Pending-payment reconciliation active (window ${PAYMENT_WINDOW_MINUTES} min)`)
}
