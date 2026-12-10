import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Filler,
} from 'chart.js'
import { Wallet, Ticket, CalendarClock, TrendingUp, Plus, ArrowRight } from 'lucide-react'
import StatCard from '@/components/common/StatCard'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import api from '@/lib/api'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Filler)

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function OrganizerOverview() {
  const [myEvents, setMyEvents] = useState([])
  const [stats, setStats] = useState({ revenue: 0, bookings: 0, cancelled: 0, upcoming: 0, rating: null })
  const [monthlyRevenue, setMonthlyRevenue] = useState(Array(12).fill(0))

  useEffect(() => {
    // Backend replies { success, data }; axios puts that body in res.data, so the payload is res.data.data
    api.get('/organizer/events')
      .then((res) => setMyEvents((res.data.data || []).slice(0, 6)))
      .catch(() => {})
    api.get('/organizer/stats')
      .then((res) => {
        const s = res.data.data || {}
        setStats((prev) => ({ ...prev, ...s }))
        setMonthlyRevenue(s.monthlyRevenue || Array(12).fill(0))
      })
      .catch(() => {})
  }, [])

  const upcoming = myEvents.filter((e) => e.status === 'upcoming').slice(0, 4)

  const revenueData = {
    labels: months,
    datasets: [{
      label: 'Revenue (NPR)',
      data: monthlyRevenue,
      borderColor: '#6C4CF1',
      backgroundColor: (ctx) => {
        const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200)
        g.addColorStop(0, 'rgba(108,76,241,0.35)')
        g.addColorStop(1, 'rgba(108,76,241,0)')
        return g
      },
      fill: true, tension: 0.4, pointRadius: 0, borderWidth: 3,
    }],
  }

  const catData = {
    labels: ['Confirmed', 'Cancelled'],
    datasets: [{ data: [stats.bookings || 0, stats.cancelled || 0], backgroundColor: ['#6C4CF1', '#FF6B6B'], borderWidth: 0 }],
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Organizer Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Here's how your events are performing.</p>
        </div>
        <Button as={Link} to="/organizer/events/new" variant="primary" icon={Plus}>Create Event</Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Wallet} label="Total Revenue" value={`NPR ${(stats.revenue || 0).toLocaleString()}`} tone="primary" index={0} />
        <StatCard icon={Ticket} label="Total Bookings" value={stats.bookings || 0} tone="accent" index={1} />
        <StatCard icon={CalendarClock} label="Upcoming Events" value={stats.upcoming ?? upcoming.length} tone="success" index={2} />
        <StatCard icon={TrendingUp} label="Avg. Rating" value={stats.rating ? `${stats.rating} ★` : 'No ratings yet'} tone="amber" index={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 dark:text-white">Revenue Trend</h3>
            <Badge variant="primary">This year</Badge>
          </div>
          <div className="h-64">
            <Line data={revenueData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148,163,184,0.15)' } } } }} />
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Booking Status</h3>
          <div className="h-56 flex items-center justify-center">
            <Doughnut data={catData} options={{ responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } } }} />
          </div>
        </Card>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white">Your Events</h3>
          <Link to="/organizer/events" className="text-sm font-semibold text-primary-600 dark:text-primary-300 flex items-center gap-1">Manage all <ArrowRight size={14} /></Link>
        </div>
        <Card className="p-2 divide-y divide-slate-100 dark:divide-white/5">
          {myEvents.map((e) => (
            <div key={e.id} className="flex items-center gap-4 p-3">
              <img src={e.banner} className="w-14 h-14 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-slate-800 dark:text-white truncate">{e.title}</p>
                <p className="text-xs text-slate-400">{e.availableSeats}/{e.seatLimit} seats available</p>
              </div>
              <Badge variant={e.status === 'sold-out' ? 'danger' : e.status === 'completed' ? 'neutral' : 'success'}>{e.status}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
