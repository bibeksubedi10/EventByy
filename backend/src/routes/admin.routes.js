import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { serializeEvent, toDbEventStatus } from '../lib/serialize.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = wrapAsyncRoutes(Router())
router.use(requireAuth, requireRole('admin'))

// GET /api/admin/stats — platform-wide dashboard numbers

router.get('/stats', async (req, res) => {
  const year = new Date().getFullYear()
  const startOfYear = new Date(year, 0, 1)
  const startOfNextYear = new Date(year + 1, 0, 1)

  const [
    totalUsers,
    totalOrganizers,
    totalEvents,
    totalBookings,
    revenueAgg,
    bookingsThisYear,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'ORGANIZER' } }),
    prisma.event.count(),
    prisma.booking.count({ where: { status: 'CONFIRMED' } }),
    prisma.booking.aggregate({
      where: { status: 'CONFIRMED' },
      _sum: { totalAmount: true },
    }),
    prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        createdAt: {
          gte: startOfYear,
          lt: startOfNextYear,
        },
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
    }),
  ])

  const monthlyRevenue = Array(12).fill(0)

  for (const booking of bookingsThisYear) {
    const month = booking.createdAt.getMonth()
    monthlyRevenue[month] += Number(booking.totalAmount)
  }

  res.json({
    success: true,
    data: {
      totalUsers,
      totalOrganizers,
      totalEvents,
      totalBookings,
      totalRevenue: Number(revenueAgg._sum.totalAmount || 0),
      monthlyRevenue,
    },
  })
})


// GET /api/admin/reports — real reporting series and event performance from MySQL.
router.get('/reports', async (req, res) => {
  const now = new Date()
  const year = now.getFullYear()
  const start = new Date(year, 0, 1)
  const nextYear = new Date(year + 1, 0, 1)
  const [users, bookings, events] = await Promise.all([
    prisma.user.findMany({ where: { createdAt: { gte: start, lt: nextYear } }, select: { createdAt: true, role: true } }),
    prisma.booking.findMany({ where: { createdAt: { gte: start, lt: nextYear } }, select: { createdAt: true, status: true, quantity: true, totalAmount: true, eventId: true } }),
    prisma.event.findMany({ include: { category: true, bookings: { select: { status: true, quantity: true, totalAmount: true } } }, orderBy: { createdAt: 'desc' }, take: 500 }),
  ])
  const userGrowth = Array(12).fill(0)
  const organizersByMonth = Array(12).fill(0)
  const bookingsByMonth = Array(12).fill(0)
  const cancellationsByMonth = Array(12).fill(0)
  const revenueByMonth = Array(12).fill(0)
  for (const user of users) {
    const month = user.createdAt.getMonth()
    userGrowth[month] += 1
    if (user.role === 'ORGANIZER') organizersByMonth[month] += 1
  }
  for (const booking of bookings) {
    const month = booking.createdAt.getMonth()
    if (booking.status === 'CANCELLED') cancellationsByMonth[month] += 1
    if (booking.status === 'CONFIRMED') {
      bookingsByMonth[month] += 1
      revenueByMonth[month] += Number(booking.totalAmount)
    }
  }
  const eventPerformance = events.map((event) => {
    const confirmed = event.bookings.filter((booking) => booking.status === 'CONFIRMED')
    return {
      id: event.id,
      title: event.title,
      category: event.category.name,
      status: String(event.status).toLowerCase().replace('_', '-'),
      bookings: confirmed.length,
      ticketsBooked: confirmed.reduce((sum, booking) => sum + booking.quantity, 0),
      revenue: confirmed.reduce((sum, booking) => sum + Number(booking.totalAmount), 0),
    }
  })
  res.json({ success: true, data: { year, userGrowth, organizersByMonth, bookingsByMonth, cancellationsByMonth, revenueByMonth, eventPerformance } })
})

// GET /api/admin/events/pending — events awaiting approval
router.get('/events/pending', async (req, res) => {
  const events = await prisma.event.findMany({
    where: { status: 'PENDING' },
    include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true },
  })
  res.json({ success: true, data: events.map(serializeEvent) })
})

// PATCH /api/admin/events/:id/review — approve or reject
router.patch('/events/:id/review', async (req, res) => {
  const { decision } = req.body // 'approved' | 'rejected'
  const event = await prisma.event.findUnique({ where: { id: Number(req.params.id) } })
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { status: toDbEventStatus(decision === 'approved' ? 'upcoming' : 'rejected') },
    include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true },
  })
  res.json({ success: true, data: serializeEvent(updated) })
})


/* PATCH /api/admin/events/:id/featured — feature or unfeature an event */
router.patch('/events/:id/featured', async (req, res) => {
  const id = Number(req.params.id)
  const { featured } = req.body

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid event ID.',
    })
  }

  if (typeof featured !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'Featured must be true or false.',
    })
  }

  const event = await prisma.event.findUnique({
    where: { id },
  })

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found.',
    })
  }

  // Only approved, upcoming events can be featured.
  if (featured && (
    !['UPCOMING', 'SOLD_OUT'].includes(String(event.status)) ||
    new Date(event.date) < new Date()
  )) {
    return res.status(400).json({
      success: false,
      message: 'Only approved events with future dates can be featured.',
    })
  }

  const updated = await prisma.event.update({
    where: { id },
    data: { featured },
    include: {
      organizer: {
        select: { id: true, name: true, avatar: true },
      },
      category: true,
    },
  })

  res.json({
    success: true,
    message: featured ? 'Event featured successfully.' : 'Event unfeatured successfully.',
    data: serializeEvent(updated),
  })
})

/* GET /api/admin/users — list registered users */
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    })

    res.json({
      success: true,
      data: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: String(user.role).toLowerCase(),
        joined: user.createdAt,
        status: user.status
          ? String(user.status).toLowerCase()
          : 'active',
      })),
    })
  } catch (error) {
    console.error('Failed to load admin users:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to load users.',
    })
  }
})

/* PATCH /api/admin/users/:id/status — suspend or reactivate a user */
router.patch('/users/:id/status', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const { status } = req.body

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      })
    }

    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be active or suspended.',
      })
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
    })

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      })
    }

    // Prevent the logged-in admin from suspending their own account.
    if (req.user?.id === id && status === 'suspended') {
      return res.status(400).json({
        success: false,
        message: 'You cannot suspend your own account.',
      })
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { status },
    })

    res.json({
      success: true,
      message: `User ${status} successfully.`,
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: String(updatedUser.role).toLowerCase(),
        status: updatedUser.status,
      },
    })
  } catch (error) {
    console.error('Failed to update user status:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update user status.',
    })
  }
})


/* GET /api/admin/organizers/pending — list pending organizer applications */
router.get('/organizers/pending', async (req, res) => {
  const users = await prisma.user.findMany({
    where: {
      role: 'ORGANIZER',
      status: 'pending',
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
      createdAt: true,
      status: true,
    },
  })

  res.json({ success: true, data: users })
})

/* PATCH /api/admin/organizers/:id/review — approve or reject an organizer */
router.patch('/organizers/:id/review', async (req, res) => {
  const id = Number(req.params.id)
  const { decision } = req.body

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid organizer ID.',
    })
  }

  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({
      success: false,
      message: 'Decision must be approved or rejected.',
    })
  }

  const organizer = await prisma.user.findUnique({
    where: { id },
  })

  if (!organizer || organizer.role !== 'ORGANIZER') {
    return res.status(404).json({
      success: false,
      message: 'Organizer not found.',
    })
  }

  if (organizer.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'This organizer application has already been reviewed.',
    })
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      status: decision === 'approved' ? 'active' : 'rejected',
    },
  })

  res.json({
    success: true,
    message: `Organizer application ${decision}.`,
    data: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: String(updated.role).toLowerCase(),
      status: updated.status,
    },
  })
})

export default router

