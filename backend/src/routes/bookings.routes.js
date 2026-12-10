import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import crypto from 'crypto'
import { prisma } from '../lib/prisma.js'
import { serializeBooking, toDbEventStatus } from '../lib/serialize.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { generateTicketQr, newTicketUid } from '../utils/qr.js'

const router = wrapAsyncRoutes(Router())

const BOOKING_INCLUDE = {
  event: { include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true } },
  tickets: true,
}

function randomBookingId() {
  // EVB-XXXXXX, e.g. EVB-482913 — short, human-readable, collision-checked via the unique constraint + retry below.
  return `EVB-${crypto.randomInt(100000, 999999)}`
}

// GET /api/bookings/me — current user's bookings
router.get('/me', requireAuth, async (req, res) => {
  const list = await prisma.booking.findMany({
    where: { userId: req.user.id },
    include: BOOKING_INCLUDE,
    orderBy: { createdAt: 'desc' },
  })
  res.json({ success: true, data: list.map(serializeBooking) })
})
// GET /api/bookings/:bookingId - retrieve one booking owned by the logged-in user
router.get('/:bookingId', requireAuth, async (req, res) => {
  const booking = await prisma.booking.findFirst({
    where: {
      bookingId: req.params.bookingId,
      userId: req.user.id,
    },
    include: BOOKING_INCLUDE,
  })

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found.',
    })
  }

  res.json({
    success: true,
    data: serializeBooking(booking),
  })
})

// POST /api/bookings — create a booking. Seat check + deduction + booking/ticket
// creation happen inside a single Prisma transaction so two simultaneous
// bookings can never both succeed against the same last-few seats.
router.post('/', requireAuth, async (req, res) => {
  const { eventId, quantity = 1 } = req.body
  const qty = Number(quantity)
  if (!Number.isInteger(Number(eventId)) || Number(eventId) <= 0 || !Number.isInteger(qty) || qty < 1 || qty > 8) {
    return res.status(400).json({ success: false, message: 'A valid event ID and a quantity between 1 and 8 are required.' })
  }

  let booking
  // Retry a few times in the rare case the random bookingId collides with an existing one.
  for (let attempt = 0; attempt < 3 && !booking; attempt++) {
    try {
      booking = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({ where: { id: Number(eventId) } })
        if (!event) {
          const err = new Error('Event not found.')
          err.status = 404
          throw err
        }
                // Block direct bookings for paid events.
        if (Number(event.ticketPrice) !== 0) {
          const err = new Error('Paid events must be booked through eSewa checkout.')
          err.status = 400
          throw err
        }
        if (!['UPCOMING', 'ONGOING'].includes(event.status)) {
          const err = new Error('This event is not open for booking.')
          err.status = 409
          throw err
        }

        // Conditional decrement is atomic in MySQL: concurrent requests cannot both reserve the same seats.
        const reservation = await tx.event.updateMany({
          where: { id: event.id, availableSeats: { gte: qty }, status: { in: ['UPCOMING', 'ONGOING'] } },
          data: { availableSeats: { decrement: qty } },
        })
        if (reservation.count !== 1) {
          const err = new Error('Not enough seats available. This event may be sold out.')
          err.status = 409
          throw err
        }
        const afterReservation = await tx.event.findUnique({ where: { id: event.id }, select: { availableSeats: true } })
        if (afterReservation.availableSeats === 0) await tx.event.update({ where: { id: event.id }, data: { status: toDbEventStatus('sold-out') } })

        const bookingId = randomBookingId()
        const created = await tx.booking.create({
          data: {
            bookingId,
            eventId: event.id,
            userId: req.user.id,
            quantity: qty,
            totalAmount: Number(event.ticketPrice) * qty,
            status: 'CONFIRMED',
            paymentMethod: 'free',
          },
        })

        const ticketsData = Array.from({ length: qty }, (_, i) => ({
          bookingId: created.id,
          ticketUid: newTicketUid(event.id, bookingId, i),
          isUsed: false,
        }))
        await tx.ticket.createMany({ data: ticketsData })

        await tx.notification.create({
          data: {
            userId: req.user.id,
            message: `Your booking for "${event.title}" is confirmed! Your QR ticket is ready.`,
            type: 'success',
          },
        })

        return created
      })
    } catch (err) {
      if (err.code === 'P2002' && attempt < 2) continue // bookingId collision — retry with a new one
      if (err.status) return res.status(err.status).json({ success: false, message: err.message })
      throw err
    }
  }
  if (!booking) return res.status(500).json({ success: false, message: 'Could not generate a unique booking ID. Please try again.' })

  // Generate QR codes after the transaction commits (file I/O shouldn't hold a DB transaction open).
  const tickets = await prisma.ticket.findMany({ where: { bookingId: booking.id } })
  for (const ticket of tickets) {
    try {
      const qrCodePath = await generateTicketQr(ticket.ticketUid)
      await prisma.ticket.update({ where: { id: ticket.id }, data: { qrCodePath } })
    } catch {
      // non-fatal in demo environments without write access
    }
  }

  const full = await prisma.booking.findUnique({ where: { id: booking.id }, include: BOOKING_INCLUDE })

  // Real-time seat update broadcast
  const updatedEvent = await prisma.event.findUnique({ where: { id: Number(eventId) } })
  req.app.get('io')?.emit('seats:update', { eventId: Number(eventId), availableSeats: updatedEvent.availableSeats })

  res.status(201).json({ success: true, data: serializeBooking(full) })
})

// POST /api/bookings/:id/cancel
router.post('/:id/cancel', requireAuth, async (req, res) => {
  const booking = await prisma.booking.findFirst({
    where: { id: Number(req.params.id), userId: req.user.id },
  })
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' })
  if (booking.status === 'CANCELLED') return res.status(400).json({ success: false, message: 'Booking already cancelled.' })
  if (booking.status === 'PENDING') return res.status(409).json({ success: false, message: 'This booking is awaiting payment confirmation and cannot be cancelled. Unpaid reservations expire automatically.' })

  const result = await prisma.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({
      where: { id: booking.id, userId: req.user.id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    })
    if (changed.count !== 1) {
      const err = new Error('Booking has already been cancelled.')
      err.status = 409
      throw err
    }
    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        availableSeats: { increment: booking.quantity },
      },
    })
    const event = await tx.event.findUnique({ where: { id: booking.eventId } })
    if (event?.status === 'SOLD_OUT') {
      await tx.event.update({ where: { id: event.id }, data: { status: toDbEventStatus('upcoming') } })
    }
    return tx.booking.findUnique({ where: { id: booking.id } })
  })

  const updatedEvent = await prisma.event.findUnique({ where: { id: booking.eventId } })
  req.app.get('io')?.emit('seats:update', { eventId: booking.eventId, availableSeats: updatedEvent.availableSeats })

  const full = await prisma.booking.findUnique({ where: { id: result.id }, include: BOOKING_INCLUDE })
  res.json({ success: true, data: serializeBooking(full) })
})

// POST /api/bookings/validate-ticket — QR scanner endpoint (organizer/admin)
router.post('/validate-ticket', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  const ticketUid = String(req.body.ticketUid || '').trim()
  if (!ticketUid) return res.status(400).json({ success: false, status: 'invalid', message: 'Enter or scan a ticket ID.' })
  const ticket = await prisma.ticket.findUnique({
    where: { ticketUid },
    include: { booking: { include: { event: true } } },
  })
  if (!ticket) return res.status(404).json({ success: false, status: 'invalid', message: 'Ticket not found.' })
  if (ticket.booking?.status !== 'CONFIRMED') return res.status(409).json({ success: false, status: 'invalid', message: 'This ticket is not attached to an active confirmed booking.' })
  if (req.user.role !== 'admin' && ticket.booking?.event?.organizerId !== req.user.id) return res.status(403).json({ success: false, status: 'invalid', message: 'You can only validate tickets for your own events.' })
  if (ticket.isUsed) return res.status(409).json({ success: false, status: 'used', message: 'Ticket already used for entry.' })

  // Atomic one-time redemption: two scanners cannot validate the same QR concurrently.
  const redeemed = await prisma.ticket.updateMany({
    where: { id: ticket.id, isUsed: false },
    data: { isUsed: true, validatedAt: new Date() },
  })
  if (redeemed.count !== 1) return res.status(409).json({ success: false, status: 'used', message: 'Ticket already used for entry.' })
  const updated = await prisma.ticket.findUnique({ where: { id: ticket.id } })
  res.json({
    success: true,
    status: 'valid',
    message: 'Entry approved.',
    data: { ticket: updated, event: ticket.booking?.event },
  })
})

export default router
