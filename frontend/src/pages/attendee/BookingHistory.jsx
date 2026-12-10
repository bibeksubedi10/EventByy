import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, MapPin, Download, QrCode } from 'lucide-react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import { useBooking } from '@/context/BookingContext'
import { useToast } from '@/context/ToastContext'

export default function BookingHistory() {
  const [tab, setTab] = useState('all')
  const [bookings, setBookings] = useState([])
  const { openBooking } = useBooking()
  const { toast } = useToast()
  const navigate = useNavigate()

  const viewTicket = (b) => {
    openBooking(b)
    navigate(`/events/${b.event.id}/ticket`)
  }

  // Cancels the booking on the server; the seats go back to the event
  const cancelBooking = async (b) => {
    if (!window.confirm(`Cancel booking ${b.bookingId}? Your seats will be released.`)) return
    try {
      const res = await api.post(`/bookings/${b.id}/cancel`)
      const updated = res.data.data
      setBookings((list) => list.map((x) => (x.id === b.id ? updated : x)))
      toast('Booking cancelled.', 'success')
    } catch (err) {
      toast(err.response?.data?.message || 'Could not cancel the booking.', 'error')
    }
  }

  useEffect(() => {
    // Backend replies { success, data }, so the list is at res.data.data
    api.get('/bookings/me')
      .then((res) => setBookings(res.data.data || []))
      .catch(() => {})
  }, [])

  const list = bookings.filter((b) => tab === 'all' ? true : tab === 'upcoming' ? new Date(b.event.date) > new Date() && b.status === 'confirmed' : tab === 'past' ? new Date(b.event.date) <= new Date() : b.status === 'cancelled')

  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">Booking History</h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">Track and manage all your event bookings.</p>

      <div className="flex gap-2 mb-6">
        {['all', 'upcoming', 'past', 'cancelled'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium capitalize ${tab === t ? 'bg-primary-500 text-white' : 'glass text-slate-600 dark:text-slate-300'}`}>{t}</button>
        ))}
      </div>

      <div className="space-y-4">
        {list.map((b) => (
          <Card key={b.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <img src={b.event.banner} className="w-full sm:w-28 h-32 sm:h-20 rounded-xl object-cover" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-bold text-slate-800 dark:text-white truncate">{b.event.title}</p>
                <Badge variant={b.status === 'confirmed' ? 'success' : 'danger'}>{b.status}</Badge>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1"><Calendar size={11} /> {new Date(b.event.date).toLocaleDateString()}</span>
                <span className="flex items-center gap-1"><MapPin size={11} /> {b.event.venue}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">Booking ID: <span className="font-mono">{b.bookingId}</span> · {b.quantity} ticket(s) · NPR {(b.totalAmount || 0).toLocaleString()}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              {b.status === 'confirmed' && (
                <Button variant="outline" size="sm" icon={QrCode} onClick={() => viewTicket(b)}>Ticket</Button>
              )}
              {b.status === 'confirmed' && new Date(b.event.date) > new Date() && (
                <Button variant="ghost" size="sm" onClick={() => cancelBooking(b)}>Cancel</Button>
              )}
            </div>
          </Card>
        ))}
        {list.length === 0 && <p className="text-center text-slate-400 py-16">No bookings in this category.</p>}
      </div>
    </div>
  )
}
