import { verifyToken } from '../utils/jwt.js'
import { prisma } from '../lib/prisma.js'
import { serializeUser } from '../lib/serialize.js'

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication token missing.' })
  }
  let payload
  try {
    payload = verifyToken(header.split(' ')[1])
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
  }
  // Database errors must reach the error handler instead of being misreported as bad credentials.
  const user = await prisma.user.findUnique({ where: { id: payload.id } })
  if (!user) return res.status(401).json({ success: false, message: 'User not found.' })
  if (user.status === 'suspended') return res.status(403).json({ success: false, message: 'Account suspended.' })
  if (user.role === 'ORGANIZER' && ['pending', 'rejected'].includes(user.status)) {
  return res.status(403).json({
    success: false,
    message: 'Your organizer account is not approved.',
  })
}
    req.user = serializeUser(user)
  next()
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' })
    }
    next()
  }
}
