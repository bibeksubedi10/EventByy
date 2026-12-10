import QRCode from 'qrcode'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'tickets')

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// Generates a QR code PNG for a ticket UID and returns its public path.
export async function generateTicketQr(ticketUid) {
  const filePath = path.join(UPLOAD_DIR, `${ticketUid}.png`)
  await QRCode.toFile(filePath, ticketUid, { width: 400, margin: 2, color: { dark: '#1E1B2E', light: '#FFFFFF' } })
  return `/uploads/tickets/${ticketUid}.png`
}

// Ticket IDs embed 48 random bits so a QR code cannot be guessed or forged
// from a booking ID alone. Existing tickets keep working (lookup is by exact UID).
import crypto from 'crypto'
export function newTicketUid(eventId, bookingId, index) {
  return `TCK-${eventId}-${bookingId}-${index}-${crypto.randomBytes(6).toString('hex')}`
}
