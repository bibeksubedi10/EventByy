import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { serializeEvent, toDbEventStatus } from '../lib/serialize.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { verifyToken } from '../utils/jwt.js'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const router = wrapAsyncRoutes(Router())
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const eventUploadsDir = path.resolve(__dirname, '../../uploads/events')
fs.mkdirSync(eventUploadsDir, { recursive: true })
const bannerUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, eventUploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `event-${req.user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)),
})

const EVENT_INCLUDE = {
  organizer: { select: { id: true, name: true, avatar: true } },
  category: true,
}


// POST /api/events/upload-banner — persist an event banner on the API server.
router.post('/upload-banner', requireAuth, requireRole('organizer', 'admin'), (req, res, next) => {
  bannerUpload.single('banner')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.code === 'LIMIT_FILE_SIZE' ? 'Banner must be 5 MB or smaller.' : 'Could not upload banner image.' })
    if (!req.file) return res.status(400).json({ success: false, message: 'Choose a valid JPG, PNG, WEBP, or GIF image.' })
    const publicBase = process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`
    res.status(201).json({ success: true, data: { url: new URL(`/uploads/events/${req.file.filename}`, publicBase).toString() } })
  })
})

// GET /api/events?q=&category=&location=&maxPrice=&sort=&page=&limit=
router.get('/', async (req, res) => {
  const { q = '', category = '', location = '', featured, maxPrice, sort = 'newest', page = 1, limit = 9 } = req.query

  const where = {
    status: { notIn: ['PENDING', 'REJECTED'] },
    ...(q ? { title: { contains: String(q) } } : {}),
    ...(category ? { category: { name: category } } : {}),
    ...(location ? { venue: { contains: String(location) } } : {}),
    ...(featured === 'true' ? { featured: true } : {}),
    // "Upcoming" means events that have not happened yet
    ...(sort === 'upcoming' ? { date: { gte: new Date() } } : {}),
    ...(maxPrice ? { ticketPrice: { lte: Number(maxPrice) } } : {}),
  }

  const orderBy =
    sort === 'upcoming' ? { date: 'asc' } :
    sort === 'popular' ? { bookings: { _count: 'desc' } } :
    sort === 'price-low' ? { ticketPrice: 'asc' } :
    sort === 'price-high' ? { ticketPrice: 'desc' } :
    { createdAt: 'desc' }

  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1)
  const take = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 9))
  const skip = (pageNumber - 1) * take

  const [total, events] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({ where, include: EVENT_INCLUDE, orderBy, skip, take }),
  ])

  res.json({
    success: true,
    data: events.map(serializeEvent),
    pagination: { total, page: pageNumber, limit: take, totalPages: Math.ceil(total / take) },
  })
})

// GET /api/events/stats/public — headline numbers for the landing page (no login needed)
router.get('/stats/public', async (req, res) => {
  const [totalEvents, totalUsers, totalBookings] = await Promise.all([
    prisma.event.count({ where: { status: { notIn: ['PENDING', 'REJECTED'] } } }),
    prisma.user.count({ where: { role: 'ATTENDEE' } }),
    prisma.booking.aggregate({ where: { status: 'CONFIRMED' }, _sum: { quantity: true } }),
  ])
  res.json({ success: true, data: { totalEvents, totalUsers, totalBookings: Number(totalBookings._sum.quantity || 0) } })
})

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ success: false, message: 'Event not found.' })
  const event = await prisma.event.findUnique({ where: { id }, include: EVENT_INCLUDE })
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
  // Pending/rejected events are visible only to their organizer and admins.
  if (['PENDING', 'REJECTED'].includes(event.status)) {
    let viewer = null
    try {
      const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null
      if (token) {
        const payload = verifyToken(token)
        viewer = await prisma.user.findUnique({ where: { id: payload.id }, select: { id: true, role: true } })
      }
    } catch { /* invalid token = anonymous */ }
    const allowed = viewer && (viewer.role === 'ADMIN' || viewer.id === event.organizerId)
    if (!allowed) return res.status(404).json({ success: false, message: 'Event not found.' })
  }
  res.json({ success: true, data: serializeEvent(event) })
})

// POST /api/events (organizer only)
router.post('/', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  const { title, categoryName, venue, date, time, price = 0, seatLimit, description, banner } = req.body
  if (!title?.trim() || !venue?.trim() || !date || !Number.isInteger(Number(seatLimit)) || Number(seatLimit) < 1 || !Number.isFinite(Number(price)) || Number(price) < 0 || Number.isNaN(new Date(date).getTime())) {
    return res.status(400).json({ success: false, message: 'title, venue, date, and seatLimit are required.' })
  }
  const category = (await prisma.category.findFirst({ where: { name: categoryName } })) || (await prisma.category.findFirst())
  if (!category) return res.status(400).json({ success: false, message: 'No categories exist yet.' })

  const event = await prisma.event.create({
    data: {
      title: title.trim(),
      slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      categoryId: category.id,
      organizerId: req.user.id,
      banner: banner || null,
      gallery: null,
      venue,
      date: new Date(date),
      time: time || '6:00 PM',
      ticketPrice: Number(price),
      seatLimit: Number(seatLimit),
      availableSeats: Number(seatLimit),
      description: description || '',
      status: toDbEventStatus(req.user.role === 'admin' ? 'upcoming' : 'pending'),
      featured: false,
    },
    include: EVENT_INCLUDE,
  })
  res.status(201).json({ success: true, data: serializeEvent(event) })
})

// PUT /api/events/:id (organizer who owns it, or admin)
router.put('/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  const event = await prisma.event.findUnique({ where: { id: Number(req.params.id) } })
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
  if (req.user.role !== 'admin' && event.organizerId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only edit your own events.' })
  }

  // Whitelist editable fields — never spread req.body (prevents changing organizerId,
  // availableSeats, featured, slug, etc. via mass assignment).
  const { price, status, categoryName, date, seatLimit, title, venue, time, description, banner } = req.body
  const data = {}
  if (title !== undefined) {
    if (!String(title).trim()) return res.status(400).json({ success: false, message: 'Title cannot be empty.' })
    data.title = String(title).trim()
  }
  if (venue !== undefined) {
    if (!String(venue).trim()) return res.status(400).json({ success: false, message: 'Venue cannot be empty.' })
    data.venue = String(venue).trim()
  }
  if (time !== undefined) data.time = String(time)
  if (description !== undefined) data.description = String(description)
  if (banner !== undefined) data.banner = banner || null
  if (price !== undefined) {
    if (!Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ success: false, message: 'Price must be zero or more.' })
    // Changing the price while payments are in flight would break amount verification.
    const inFlight = await prisma.booking.count({ where: { eventId: event.id, status: 'PENDING' } })
    if (inFlight && Number(price) !== Number(event.ticketPrice)) return res.status(409).json({ success: false, message: 'Price cannot change while payments are pending for this event.' })
    data.ticketPrice = Number(price)
  }
  // Only administrators may change lifecycle/review status; organizers cannot self-approve.
  if (status !== undefined && req.user.role === 'admin') data.status = toDbEventStatus(status)
  if (date !== undefined) {
    if (Number.isNaN(new Date(date).getTime())) return res.status(400).json({ success: false, message: 'Invalid event date.' })
    data.date = new Date(date)
  }
  if (seatLimit !== undefined) {
    const nextLimit = Number(seatLimit)
    if (!Number.isInteger(nextLimit) || nextLimit < 1) return res.status(400).json({ success: false, message: 'Seat limit must be a positive whole number.' })
    const sold = await prisma.booking.aggregate({ where: { eventId: event.id, status: { in: ['CONFIRMED', 'PENDING'] } }, _sum: { quantity: true } })
    const reserved = Number(sold._sum.quantity || 0)
    if (nextLimit < reserved) return res.status(409).json({ success: false, message: `Seat limit cannot be below the ${reserved} tickets already booked.` })
    data.seatLimit = nextLimit
    data.availableSeats = nextLimit - reserved
    if (data.availableSeats > 0 && event.status === 'SOLD_OUT') data.status = 'UPCOMING'
    if (data.availableSeats === 0) data.status = 'SOLD_OUT'
  }
  if (categoryName) {
    const category = await prisma.category.findFirst({ where: { name: categoryName } })
    if (category) data.categoryId = category.id
  }

  const updated = await prisma.event.update({ where: { id: event.id }, data, include: EVENT_INCLUDE })
  res.json({ success: true, data: serializeEvent(updated) })
})

// DELETE /api/events/:id
router.delete('/:id', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  const event = await prisma.event.findUnique({ where: { id: Number(req.params.id) } })
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
  if (req.user.role !== 'admin' && event.organizerId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only delete your own events.' })
  }
  const [bookingCount, reviewCount, wishlistCount] = await Promise.all([
    prisma.booking.count({ where: { eventId: event.id } }),
    prisma.review.count({ where: { eventId: event.id } }),
    prisma.wishlist.count({ where: { eventId: event.id } }),
  ])
  if (bookingCount || reviewCount || wishlistCount) return res.status(409).json({ success: false, message: 'This event has related records and cannot be deleted. Mark it completed or rejected instead.' })
  await prisma.event.delete({ where: { id: event.id } })
  res.json({ success: true, message: 'Event deleted.' })
})

export default router
