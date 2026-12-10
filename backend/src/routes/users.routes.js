import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { serializeUser, serializeEvent } from '../lib/serialize.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const router = wrapAsyncRoutes(Router())
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const avatarUploadsDir = path.resolve(__dirname, '../../uploads/avatars')
fs.mkdirSync(avatarUploadsDir, { recursive: true })
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, avatarUploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `avatar-${req.user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`)
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)),
})

// POST /api/users/me/avatar — upload your own display photo (any signed-in role).
router.post('/me/avatar', requireAuth, avatarUpload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose a JPG, PNG, WEBP or GIF image (max 2 MB).' })
  // Absolute URL so the image loads from the SPA origin (and in production).
  const apiBase = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '')
  const avatar = `${apiBase}/uploads/avatars/${req.file.filename}`
  const updated = await prisma.user.update({ where: { id: req.user.id }, data: { avatar } })
  res.json({ success: true, data: serializeUser(updated) })
})

// GET /api/users/me/wishlist — persistent wishlist for the signed-in attendee.
router.get('/me/wishlist', requireAuth, async (req, res) => {
  const entries = await prisma.wishlist.findMany({
    where: { userId: req.user.id },
    include: { event: { include: { organizer: { select: { id: true, name: true, avatar: true } }, category: true } } },
    orderBy: { event: { date: 'asc' } },
  })
  res.json({ success: true, data: entries.map((entry) => serializeEvent(entry.event)) })
})

// POST /api/users/me/wishlist/:eventId — add an event to the signed-in user's wishlist.
router.post('/me/wishlist/:eventId', requireAuth, async (req, res) => {
  const eventId = Number(req.params.eventId)
  if (!Number.isInteger(eventId) || eventId <= 0) return res.status(400).json({ success: false, message: 'Invalid event ID.' })
  const event = await prisma.event.findUnique({ where: { id: eventId } })
  if (!event || ['PENDING', 'REJECTED'].includes(event.status)) return res.status(404).json({ success: false, message: 'Event not found.' })
  await prisma.wishlist.upsert({
    where: { userId_eventId: { userId: req.user.id, eventId } },
    create: { userId: req.user.id, eventId },
    update: {},
  })
  res.status(201).json({ success: true, message: 'Event added to wishlist.' })
})

// DELETE /api/users/me/wishlist/:eventId — remove an event from the wishlist.
router.delete('/me/wishlist/:eventId', requireAuth, async (req, res) => {
  const eventId = Number(req.params.eventId)
  if (!Number.isInteger(eventId) || eventId <= 0) return res.status(400).json({ success: false, message: 'Invalid event ID.' })
  await prisma.wishlist.deleteMany({ where: { userId: req.user.id, eventId } })
  res.json({ success: true, message: 'Event removed from wishlist.' })
})

// GET /api/users (admin only)
router.get('/', requireAuth, requireRole('admin'), async (req, res) => {
  const users = await prisma.user.findMany()
  res.json({ success: true, data: users.map(serializeUser) })
})

// PATCH /api/users/:id/status (admin only) — suspend / reactivate
router.patch('/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: Number(req.params.id) } })
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' })
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { status: user.status === 'active' ? 'suspended' : 'active' },
  })
  res.json({ success: true, data: serializeUser(updated) })
})

// PUT /api/users/me — update own profile
router.put('/me', requireAuth, async (req, res) => {
  const { name, phone, avatar } = req.body
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 100)) return res.status(400).json({ success: false, message: 'Enter a valid name (max 100 characters).' })
  if (phone !== undefined && phone !== '' && !/^[0-9+\-\s()]{6,20}$/.test(String(phone))) return res.status(400).json({ success: false, message: 'Enter a valid phone number.' })
  if (avatar !== undefined && avatar !== '' && !/^(?:https?:\/\/|\/uploads\/)/i.test(String(avatar))) return res.status(400).json({ success: false, message: 'Avatar must be an http(s) URL or an uploaded image path.' })
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...(name ? { name: name.trim() } : {}),
      ...(phone ? { phone } : {}),
      ...(avatar ? { avatar } : {}),
    },
  })
  res.json({ success: true, data: serializeUser(updated) })
})

export default router
