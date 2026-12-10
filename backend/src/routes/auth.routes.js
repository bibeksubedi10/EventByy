import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { toDbRole, serializeUser } from '../lib/serialize.js'
import { signToken } from '../utils/jwt.js'
import { requireAuth } from '../middleware/auth.js'

const router = wrapAsyncRoutes(Router())

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, password, role = 'attendee' } = req.body
  const email = String(req.body.email || '').trim().toLowerCase()
  if (!String(name || '').trim() || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address.' })
  if (String(password).length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' })
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists.' })
  }
  const hashed = await bcrypt.hash(password, 10)
  const safeRole = ['attendee', 'organizer'].includes(role) ? role : 'attendee'
 
const user = await prisma.user.create({
  data: {
    name: String(name).trim(),
    email,
    password: hashed,
    role: toDbRole(safeRole),
    avatar: `https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`,
    status: safeRole === 'organizer' ? 'pending' : 'active',
    isVerified: false,
  },
})

if (safeRole === 'organizer') {
  return res.status(201).json({
    success: true,
    message: 'Your organizer application has been submitted. Please wait for admin approval.',
    pendingApproval: true,
  })
}

const token = signToken({ id: user.id, role: safeRole })
res.status(201).json({ success: true, token, user: serializeUser(user) }) })


// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { password } = req.body
  const email = String(req.body.email || '').trim().toLowerCase()
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required.' })
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' })
  const valid = await bcrypt.compare(password || '', user.password)
  if (!valid) return res.status(401).json({ success: false, message: 'Invalid email or password.' })
if (user.status === 'suspended') {
  return res.status(403).json({
    success: false,
    message: 'Your account has been suspended.',
  })
}

if (user.role === 'ORGANIZER' && user.status === 'pending') {
  return res.status(403).json({
    success: false,
    message: 'Your organizer account is awaiting admin approval.',
    pendingApproval: true,
  })
}

if (user.role === 'ORGANIZER' && user.status === 'rejected') {
  return res.status(403).json({
    success: false,
    message: 'Your organizer application was rejected. Please contact the administrator.',
  })
}  const safeUser = serializeUser(user)
  const token = signToken({ id: user.id, role: safeUser.role })
  res.json({ success: true, token, user: safeUser })
})

// Account recovery is disabled until a real email provider and expiring reset-token flow are configured.
router.post('/forgot-password', (_req, res) => {
  res.status(503).json({ success: false, message: 'Password recovery email is not configured on this server yet. Contact the platform administrator.' })
})

router.post('/verify-otp', (_req, res) => {
  res.status(503).json({ success: false, message: 'Email OTP verification is not configured on this server yet.' })
})

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user })
})

export default router
