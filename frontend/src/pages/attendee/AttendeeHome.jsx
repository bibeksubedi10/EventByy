import { Link } from 'react-router-dom'
import { Ticket, Bell, ArrowRight, Calendar } from 'lucide-react'
import Card from '@/components/ui/Card'
import EventCard from '@/components/common/EventCard'
import { useAuth } from '@/context/AuthContext'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

export default function AttendeeHome() {
  const { user } = useAuth()
  const [recommended, setRecommended] = useState([])
  const [bookings, setBookings] = useState([])
  const [unread, setUnread] = useState(0)

  // The backend replies { success, data }, so each payload is res.data.data
  useEffect(() => {
    api.get('/events', { params: { sort: 'popular', limit: 4 } })
      .then((res) => setRecommended(res.data.data || []))
      .catch(() => {})
    api.get('/bookings/me')
      .then((res) => setBookings(res.data.data || []))
      .catch(() => {})
    api.get('/notifications')
      .then((res) => setUnread((res.data.data || []).filter((n) => !n.isRead).length))
      .catch(() => {})
  }, [])

  const myBookings = bookings.slice(0, 3)
  const activeTickets = bookings.filter((b) => b.status === 'confirmed' && new Date(b.event.date) > new Date()).length

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Hey {user?.name?.split(' ')[0]}, welcome back 👋</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Here's what's happening with your events.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          [Ticket, 'Active tickets', activeTickets, 'primary'],
          [Calendar, 'Total bookings', bookings.length, 'accent'],
          [Bell, 'Unread notifications', unread, 'success'],
        ].map(([Icon, label, value, tone], i) => (
          <Card key={label} className="p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${tone === 'primary' ? 'bg-primary-500/10 text-primary-600' : tone === 'accent' ? 'bg-accent-500/10 text-accent-600' : 'bg-emerald-500/10 text-emerald-600'}`}>
              <Icon size={19} />
            </div>
            <div>
              <p className="text-xl font-extrabold text-slate-800 dark:text-white">{value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-slate-800 dark:text-white">Recent bookings</h2>
          <Link to="/app/bookings" className="text-sm font-semibold text-primary-600 dark:text-primary-300 flex items-center gap-1">View all <ArrowRight size={14} /></Link>
        </div>
        <Card className="p-2 divide-y divide-slate-100 dark:divide-white/5">
          {myBookings.map((b) => (
            <div key={b.id} className="flex items-center gap-4 p-3">
              <img src={b.event.banner} className="w-14 h-14 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-slate-800 dark:text-white truncate">{b.event.title}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><Calendar size={11} /> {new Date(b.event.date).toLocaleDateString()}</p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{b.status}</span>
            </div>
          ))}
        </Card>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-slate-800 dark:text-white">Recommended for you</h2>
          <Link to="/events" className="text-sm font-semibold text-primary-600 dark:text-primary-300 flex items-center gap-1">Explore <ArrowRight size={14} /></Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recommended.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
        </div>
      </div>
    </div>
  )
}
