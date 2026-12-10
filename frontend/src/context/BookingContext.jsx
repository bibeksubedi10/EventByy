import { createContext, useContext, useState, useCallback } from 'react'
import api from '@/lib/api'

const BookingContext = createContext(null)

function fromServerBooking(b, fallbackEvent) {
  return {
    event: b.event || fallbackEvent,
    quantity: b.quantity,
    totalAmount: b.totalAmount,
    bookingId: b.bookingId,
    tickets: b.tickets || [],
    status: b.status,
    createdAt: b.createdAt,
    dbId: b.id,
  }
}

export function BookingProvider({ children }) {
  const [draft, setDraft] = useState(null) // { event, quantity, totalAmount, bookingId, tickets, status, dbId }

  // Seat selection step: remember what the attendee chose. Nothing is saved on the server yet.
  const startBooking = useCallback((event, quantity) => {
    const next = {
      event,
      quantity,
      totalAmount: (event.price || 0) * quantity,
      bookingId: null,
      tickets: [],
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    setDraft(next)
    return next
  }, [])

  // Checkout step: create the booking on the server. The backend checks the seats, deducts them and
  // saves the booking + tickets in one database transaction. Returns { success } or { success:false, message }.
  const confirmBooking = useCallback(async (paymentMethod) => {
  if (!draft) {
    return { success: false, message: 'No booking in progress.' }
  }

  if (draft.dbId) {
    return { success: true, bookingId: draft.bookingId }
  }

  try {
    const res = await api.post('/bookings', {
      eventId: draft.event.id,
      quantity: draft.quantity,
      paymentMethod,
    })

    const booking = res.data.data

    setDraft(fromServerBooking(booking, draft.event))

    return {
      success: true,
      bookingId: booking.bookingId,
    }
  } catch (err) {
    return {
      success: false,
      message:
        err.response?.data?.message ||
        'Could not complete the booking. Please try again.',
    }
  }
}, [draft])

  // Booking History: open an existing booking on the ticket page.
  const openBooking = useCallback((booking) => {
    setDraft(fromServerBooking(booking, booking.event))
  }, [])

  return (
    <BookingContext.Provider value={{ draft, startBooking, confirmBooking, openBooking, setDraft }}>
      {children}
    </BookingContext.Provider>
  )
}

export function useBooking() {
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error('useBooking must be used within BookingProvider')
  return ctx
}
