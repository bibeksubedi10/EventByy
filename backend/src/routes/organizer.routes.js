import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { serializeEvent, serializeBooking } from '../lib/serialize.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = wrapAsyncRoutes(Router())
router.use(requireAuth, requireRole('organizer', 'admin'))

// Admins see everything; organizers only see their own events.
const ownerFilter = (user) => (user.role === 'admin' ? {} : { organizerId: user.id })

// GET /api/organizer/events — the logged-in organizer's own events
router.get('/events', async (req, res) => {
  const events = await prisma.event.findMany({
    where: ownerFilter(req.user),
    include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ success: true, data: events.map(serializeEvent) })
})

// GET /api/organizer/stats — numbers for the organizer dashboard
router.get('/stats', async (req, res) => {
  const eventWhere = { event: ownerFilter(req.user) }
  const yearStart = new Date(new Date().getFullYear(), 0, 1)

  const [confirmed, cancelled, upcoming, ratingAgg, yearBookings] = await Promise.all([
    prisma.booking.aggregate({ where: { ...eventWhere, status: 'CONFIRMED' }, _sum: { totalAmount: true }, _count: true }),
    prisma.booking.count({ where: { ...eventWhere, status: 'CANCELLED' } }),
    prisma.event.count({ where: { ...ownerFilter(req.user), status: 'UPCOMING' } }),
    prisma.review.aggregate({ where: { event: ownerFilter(req.user) }, _avg: { rating: true } }),
    prisma.booking.findMany({
      where: { ...eventWhere, status: 'CONFIRMED', createdAt: { gte: yearStart } },
      select: { totalAmount: true, createdAt: true },
    }),
  ])

  const monthlyRevenue = Array(12).fill(0)
  for (const b of yearBookings) monthlyRevenue[b.createdAt.getMonth()] += Number(b.totalAmount)

  res.json({
    success: true,
    data: {
      revenue: Number(confirmed._sum.totalAmount || 0),
      bookings: confirmed._count,
      cancelled,
      upcoming,
      rating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : null,
      monthlyRevenue,
    },
  })
})

// GET /api/organizer/attendees — bookings made on this organizer's events (used later by AttendeeList)
router.get('/attendees', async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { event: ownerFilter(req.user) },
    include: {
      event: { include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true } },
      user: true,
      tickets: true,
    },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ success: true, data: bookings.map(serializeBooking) })
})

export default router
