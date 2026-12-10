import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Minus, Plus, ArrowRight } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Breadcrumb from '@/components/common/Breadcrumb'
import api from '@/lib/api'
import { subscribeSeats } from '@/lib/socket'
import { useBooking } from '@/context/BookingContext'

export default function SeatSelection() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { startBooking } = useBooking()
  const [event, setEvent] = useState(null)
  const [loadStatus, setLoadStatus] = useState('loading') // loading | ready | notfound
  const [quantity, setQuantity] = useState(1)

  // Load the event from the backend (it replies { success, data }, so the event is res.data.data)
  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => { setEvent(res.data.data); setLoadStatus('ready') })
      .catch(() => setLoadStatus('notfound'))
  }, [id])

  // Keep the seat count live while the page is open
  useEffect(() => subscribeSeats(id, (availableSeats) => {
    setEvent((prev) => (prev ? { ...prev, availableSeats } : prev))
  }), [id])

  if (loadStatus === 'loading') {
    return <div className="text-center py-24 text-sm text-slate-400">Loading event...</div>
  }
  if (loadStatus === 'notfound' || !event) {
    return (
      <div className="text-center py-24">
        <p className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Event not found.</p>
        <Button variant="primary" onClick={() => navigate('/events')}>Back to events</Button>
      </div>
    )
  }

  const soldOut = event.status === 'sold-out' || event.availableSeats <= 0
  if (soldOut || !['upcoming', 'ongoing'].includes(event.status)) {
    return (
      <div className="text-center py-24">
        <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
          {soldOut ? 'This event is sold out.' : 'This event is not open for booking.'}
        </p>
        <p className="text-sm text-slate-400 mb-4">{event.title}</p>
        <Button variant="primary" onClick={() => navigate(`/events/${event.id}`)}>Back to event</Button>
      </div>
    )
  }

  const maxTickets = Math.min(8, event.availableSeats)
  const effectiveQty = Math.min(quantity, maxTickets)
  const total = effectiveQty * event.price

  const handleContinue = () => {
    if (effectiveQty === 0) return
    startBooking(event, effectiveQty)
    navigate(`/events/${event.id}/checkout`)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'Events', to: '/events' }, { label: event.title, to: `/events/${event.id}` }, { label: 'Book Tickets' }]} />

      <div className="flex items-center gap-3 mb-8">
        {['Select', 'Checkout', 'Payment', 'Ticket'].map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div className={`flex items-center gap-2 ${i === 0 ? 'text-primary-600 dark:text-primary-300 font-semibold' : 'text-slate-400'}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${i === 0 ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-white/10'}`}>{i + 1}</span>
              <span className="text-sm hidden sm:inline">{s}</span>
            </div>
            {i < 3 && <div className="w-6 sm:w-10 h-px bg-slate-200 dark:bg-white/10" />}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="p-6">
            <h2 className="font-display text-xl font-bold text-slate-800 dark:text-white mb-1">{event.title}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">{event.venue}</p>
            <p className="text-xs text-slate-400 mb-6">{event.availableSeats} of {event.seatLimit} seats left</p>

            <div className="flex items-center justify-between glass rounded-xl p-5">
              <div>
                <p className="font-semibold text-slate-800 dark:text-white">Number of tickets</p>
                <p className="text-xs text-slate-400">Live capacity · Max 8 per booking</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-9 h-9 rounded-lg glass flex items-center justify-center text-slate-600 dark:text-slate-300"><Minus size={15} /></button>
                <span className="w-8 text-center font-bold text-slate-800 dark:text-white">{quantity}</span>
                <button onClick={() => setQuantity((q) => Math.min(maxTickets, q + 1))} className="w-9 h-9 rounded-lg glass flex items-center justify-center text-slate-600 dark:text-slate-300" disabled={quantity >= maxTickets}><Plus size={15} /></button>
              </div>
            </div>

          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="p-6 sticky top-28">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4">Booking Summary</h3>
            <div className="space-y-2.5 text-sm mb-4">
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Tickets</span><span className="font-medium text-slate-700 dark:text-slate-200">{effectiveQty}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Price / ticket</span><span className="font-medium text-slate-700 dark:text-slate-200">{event.price === 0 ? 'Free' : `NPR ${event.price}`}</span></div>
            </div>
            <div className="h-px bg-slate-100 dark:bg-white/10 my-4" />
            <div className="flex justify-between mb-6">
              <span className="font-bold text-slate-800 dark:text-white">Total</span>
              <span className="font-extrabold text-xl text-slate-800 dark:text-white">{total === 0 ? 'Free' : `NPR ${total.toLocaleString()}`}</span>
            </div>
            <Button variant="primary" size="lg" className="w-full" icon={ArrowRight} iconRight disabled={effectiveQty === 0} onClick={handleContinue}>
              Continue to Checkout
            </Button>
          </Card>
        </div>
      </div>
    </div>
  )
}
