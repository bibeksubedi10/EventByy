import jwt from 'jsonwebtoken'

const isProd = process.env.NODE_ENV === 'production'
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  if (isProd) throw new Error('JWT_SECRET must be set to a random value of at least 32 characters in production.')
  console.warn('⚠️  JWT_SECRET is missing or short — using an insecure development secret. Set a strong JWT_SECRET in .env.')
}
const SECRET = process.env.JWT_SECRET || 'dev_secret_change_me'
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN })
}

export function verifyToken(token) {
  return jwt.verify(token, SECRET, { algorithms: ['HS256'] })
}
