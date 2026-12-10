import { io } from 'socket.io-client'

// The backend broadcasts 'seats:update' ({ eventId, availableSeats }) after every booking or cancellation.
// In production set VITE_SOCKET_URL to your deployed backend address.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket
function getSocket() {
  if (!socket) socket = io(SOCKET_URL)
  return socket
}

// Calls onUpdate(availableSeats) whenever the seat count of this event changes.
// Returns a cleanup function (use it as the return value of useEffect).
export function subscribeSeats(eventId, onUpdate) {
  const s = getSocket()
  const handler = (payload) => {
    if (Number(payload.eventId) === Number(eventId)) onUpdate(payload.availableSeats)
  }
  s.on('seats:update', handler)
  return () => s.off('seats:update', handler)
}
