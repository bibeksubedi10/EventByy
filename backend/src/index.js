import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import morgan from 'morgan'
import path from 'path'
import { fileURLToPath } from 'url'
import { createServer } from 'http'
import { Server } from 'socket.io'

import authRoutes from './routes/auth.routes.js'
import eventsRoutes from './routes/events.routes.js'
import bookingsRoutes from './routes/bookings.routes.js'
import categoriesRoutes from './routes/categories.routes.js'
import usersRoutes from './routes/users.routes.js'
import notificationsRoutes from './routes/notifications.routes.js'
import adminRoutes from './routes/admin.routes.js'
import organizerRoutes from './routes/organizer.routes.js'
import paymentsRoutes from './routes/payments.routes.js'
import esewaCheckoutRoutes from './routes/esewaCheckout.routes.js'
import { prisma } from './lib/prisma.js'
import { startReconciliationJob } from './services/paymentService.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const httpServer = createServer(app)

const isProd = process.env.NODE_ENV === 'production'
// Allowed browser origins (comma-separated CLIENT_URL). Wildcard is only tolerated outside production.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim().replace(/\/$/, ''))
if (isProd && (allowedOrigins.includes('*') || !process.env.CLIENT_URL)) throw new Error('Set CLIENT_URL to your frontend origin(s) in production.')
const corsOrigin = (origin, cb) => cb(null, !origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin))

const io = new Server(httpServer, { cors: { origin: corsOrigin } })

app.set('io', io)

// Seat counts are broadcast read-only from the server. Clients may only join a
// numeric event room to receive updates; they cannot emit seat data.
io.on('connection', (socket) => {
  socket.on('join:event', (eventId) => {
    const id = Number(eventId)
    if (Number.isInteger(id) && id > 0) socket.join(`event:${id}`)
  })
})

app.set('trust proxy', 1) // behind the Cloudflare tunnel / reverse proxy so rate limits see real client IPs
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })) // uploads are shown from the SPA origin
app.use(cors({ origin: corsOrigin }))
// eSewa UAT checkout bridge (serves eSewa's SPA + proxies its API).
// Must run before express.json so proxied bodies stay raw.
app.use(esewaCheckoutRoutes)
app.use(express.json({ limit: '100kb' }))
app.use(morgan(isProd ? 'combined' : 'dev'))
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { dotfiles: 'deny', index: false }))

const limiter = (windowMs, max, message) => rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message } })
app.use('/api', limiter(60 * 1000, 300, 'Too many requests. Please slow down.'))
app.use('/api/auth/login', limiter(15 * 60 * 1000, 10, 'Too many login attempts. Try again in 15 minutes.'))
app.use('/api/auth/register', limiter(60 * 60 * 1000, 10, 'Too many sign-up attempts. Try again later.'))
app.use('/api/auth/forgot-password', limiter(60 * 60 * 1000, 5, 'Too many requests. Try again later.'))
app.use('/api/auth/verify-otp', limiter(15 * 60 * 1000, 10, 'Too many attempts. Try again later.'))
app.use('/api/payments/esewa/initiate', limiter(10 * 60 * 1000, 20, 'Too many payment attempts. Try again shortly.'))
app.use('/api/bookings/validate-ticket', limiter(60 * 1000, 120, 'Too many scans. Slow down.'))

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ success: true, api: 'ok', database: 'connected', timestamp: new Date() })
  } catch (error) {
    console.error('Health check database query failed:', error.message)
    res.status(503).json({ success: false, api: 'ok', database: 'disconnected', message: 'API is running but the database is unavailable.' })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/events', eventsRoutes)
app.use('/api/bookings', bookingsRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/notifications', notificationsRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/organizer', organizerRoutes)
app.use('/api/payments', paymentsRoutes)

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found.' }))

// Prevent unexpected database/route failures from becoming unhandled rejections.
process.on('unhandledRejection', (reason) => { console.error('Unhandled promise rejection:', reason) })

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err)
  const status = err.status || (err.code === 'P2002' ? 409 : err.code === 'P2003' ? 409 : 500)
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error.' : (err.message || 'Internal server error.')
  res.status(status).json({ success: false, message })
})

const PORT = process.env.PORT || 5000
httpServer.listen(PORT, () => {
  console.log(`\n🎟️  EventBy API listening on http://localhost:${PORT}`)
  startReconciliationJob(io)
})
