import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  MapPin, Calendar, Clock, Users, Share2, Heart, ArrowLeft, Ticket,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Breadcrumb from '@/components/common/Breadcrumb'
import EventCard from '@/components/common/EventCard'
import api from '@/lib/api'
import { subscribeSeats } from '@/lib/socket'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

// The gallery is stored as text in the database: accept a JSON list, a comma-separated list, or a real array.
function toList(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return value.split(',').map((s) => s.trim()).filter(Boolean)
  }
}

export default function EventDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()
  const [event, setEvent] = useState(null)
  const [related, setRelated] = useState([])
  const [loadStatus, setLoadStatus] = useState('loading') // loading | ready | notfound
  const [wishlisted, setWishlisted] = useState(false)
  const [tab, setTab] = useState('about')
  const [wishlistSaving, setWishlistSaving] = useState(false)

  // Load the event (and a few others from the same category) from the backend.
  // The backend replies { success, data }, so the payload is res.data.data.
  useEffect(() => {
    let cancelled = false
    setLoadStatus('loading')
    setEvent(null)
    setRelated([])
    setTab('about')
    api.get(`/events/${id}`)
      .then((res) => {
        if (cancelled) return
        const ev = res.data.data
        setEvent(ev)
        setLoadStatus('ready')
        if (user) api.get('/users/me/wishlist').then((w) => setWishlisted((w.data.data || []).some((item) => item.id === ev.id))).catch(() => {})
        else setWishlisted(false)
        api.get('/events', { params: { category: ev.category, limit: 4 } })
          .then((r) => { if (!cancelled) setRelated((r.data.data || []).filter((e) => e.id !== ev.id).slice(0, 3)) })
          .catch(() => {})
      })
      .catch(() => { if (!cancelled) setLoadStatus('notfound') })
    return () => { cancelled = true }
  }, [id, user?.id])

  // Live seat count: updates instantly when anyone books or cancels this event.
  useEffect(() => {
    return subscribeSeats(id, (availableSeats) => {
      setEvent((prev) => {
        if (!prev) return prev
        let status = prev.status
        if (availableSeats <= 0 && status === 'upcoming') status = 'sold-out'
        if (availableSeats > 0 && status === 'sold-out') status = 'upcoming'
        return { ...prev, availableSeats, status }
      })
    })
  }, [id])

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

  const date = new Date(event.date)
  const gallery = toList(event.gallery)
  const soldOut = event.status === 'sold-out' || event.availableSeats <= 0
  const open = !soldOut && ['upcoming', 'ongoing'].includes(event.status)
  const closedLabel = soldOut ? 'Sold Out'
    : event.status === 'completed' ? 'Event Ended'
    : event.status === 'pending' ? 'Awaiting Approval'
    : 'Booking Closed'
  const seatPercent = event.seatLimit > 0 ? (event.availableSeats / event.seatLimit) * 100 : 0
  const tabs = ['about', ...(gallery.length ? ['gallery'] : []), 'reviews']

  const handleBook = () => {
    if (!user) { toast('Please log in to book tickets.', 'info'); navigate('/login'); return }
    navigate(`/events/${event.id}/book`)
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('Link copied to clipboard!', 'success')
    } catch {
      toast('Could not copy the link.', 'error')
    }
  }

  const toggleWishlist = async () => {
    if (!user) { toast('Sign in to save events to your wishlist.', 'error'); return }
    if (wishlistSaving) return
    setWishlistSaving(true)
    try {
      if (wishlisted) await api.delete(`/users/me/wishlist/${event.id}`)
      else await api.post(`/users/me/wishlist/${event.id}`)
      setWishlisted(!wishlisted)
      toast(wishlisted ? 'Removed from your wishlist.' : 'Added to your wishlist.', 'success')
    } catch (err) { toast(err.response?.data?.message || 'Could not update wishlist.', 'error') }
    finally { setWishlistSaving(false) }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'Events', to: '/events' }, { label: event.title }]} />

      <div className="relative rounded-3xl overflow-hidden h-64 sm:h-96 mb-8">
        {event.banner
          ? <img src={event.banner} alt={event.title} className="w-full h-full object-cover" />
          : <div className="w-full h-full gradient-primary" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" />
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 glass-strong rounded-full p-2.5 text-white bg-black/20">
          <ArrowLeft size={18} />
        </button>
        <div className="absolute top-4 right-4 flex gap-2">
          <button onClick={toggleWishlist} disabled={wishlistSaving} aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'} className="glass-strong rounded-full p-2.5 bg-black/20">
            <Heart size={18} className={wishlisted ? 'fill-accent-500 text-accent-500' : 'text-white'} />
          </button>
          <button onClick={handleShare} className="glass-strong rounded-full p-2.5 bg-black/20">
            <Share2 size={18} className="text-white" />
          </button>
        </div>
        <div className="absolute bottom-0 left-0 p-6 sm:p-8">
          <div className="flex gap-2 mb-3">
            <Badge variant="primary">{event.category}</Badge>
            {soldOut && <Badge variant="danger">Sold Out</Badge>}
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white max-w-2xl leading-tight">{event.title}</h1>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              [Calendar, date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })],
              [Clock, event.time],
              [MapPin, event.venue],
            ].map(([Icon, text], i) => (
              <Card key={i} className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center shrink-0">
                  <Icon size={17} className="text-primary-500" />
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-tight">{text}</p>
              </Card>
            ))}
          </div>

          <Card className="p-1">
            <div className="flex gap-1 p-2">
              {tabs.map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-primary-500 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'}`}>
                  {t}
                </button>
              ))}
            </div>
            <div className="p-5 pt-2">
              {tab === 'about' && (
                <div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-5">{event.description}</p>
                  <div className="rounded-xl h-48 bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400 text-sm gap-2">
                    <MapPin size={16} /> Map preview placeholder — {event.venue}
                  </div>
                  {event.organizer && (
                    <div className="flex items-center gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-white/10">
                      {event.organizer.avatar
                        ? <img src={event.organizer.avatar} className="w-12 h-12 rounded-full object-cover" />
                        : <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-white font-bold">{event.organizer.name?.[0]}</div>}
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">{event.organizer.name}</p>
                        <p className="text-xs text-slate-400">Event organizer</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {tab === 'gallery' && (
                <div className="grid grid-cols-3 gap-3">
                  {gallery.map((g, i) => <img key={i} src={g} className="rounded-xl h-32 w-full object-cover" />)}
                </div>
              )}
              {tab === 'reviews' && (
                <p className="text-sm text-slate-400">No reviews yet for this event.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="p-6 sticky top-28">
            <div className="flex items-end justify-between mb-5">
              <span className="text-3xl font-extrabold text-slate-800 dark:text-white">{event.price === 0 ? 'Free' : `NPR ${event.price.toLocaleString()}`}</span>
              {event.price !== 0 && <span className="text-xs text-slate-400 mb-1">/ ticket</span>}
            </div>

            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><Users size={14} /> Seats available</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">{event.availableSeats} / {event.seatLimit}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-white/10 mb-6 overflow-hidden">
              <div className="h-full gradient-primary rounded-full transition-all" style={{ width: `${seatPercent}%` }} />
            </div>

            <Button
              variant={open ? 'primary' : 'ghost'}
              size="lg"
              className="w-full"
              disabled={!open}
              icon={Ticket}
              onClick={handleBook}
            >
              {open ? 'Book Ticket' : closedLabel}
            </Button>
            <p className="text-xs text-center text-slate-400 mt-4">Instant QR ticket · Secure eSewa checkout</p>
          </Card>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-16">
          <h3 className="font-display text-2xl font-extrabold text-slate-800 dark:text-white mb-6">More in {event.category}</h3>
          <div className="grid sm:grid-cols-3 gap-6">
            {related.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
          </div>
        </div>
      )}
    </div>
  )
}
