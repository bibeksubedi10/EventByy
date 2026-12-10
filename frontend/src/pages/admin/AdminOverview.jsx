import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js'
import { Users, Briefcase, CalendarDays, Wallet, Ticket, CheckCircle2, AlertTriangle } from 'lucide-react'
import StatCard from '@/components/common/StatCard'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const activities = []

export default function AdminOverview() {
  const [stats, setStats] = useState({
  totalUsers: 0,
  totalOrganizers: 0,
  totalEvents: 0,
  totalBookings: 0,
  totalRevenue: 0,
})
const [pendingEvents, setPendingEvents] = useState([])
const [pendingLoading, setPendingLoading] = useState(true)
const [pendingError, setPendingError] = useState('')

useEffect(() => {
  api.get('/admin/stats')
    .then((response) => {
      setStats(response.data.data)
    })
    .catch((error) => {
      console.error('Failed to load admin statistics:', error)
    })
}, [])
useEffect(() => {
  api.get('/admin/events/pending')
    .then((response) => {
      setPendingEvents(response.data.data || [])
    })
    .catch((error) => {
      console.error('Failed to load pending events:', error)
      setPendingError('Could not load pending events.')
    })
    .finally(() => {
      setPendingLoading(false)
    })
}, [])
  const revenueData = {
    labels: months,
    datasets: [{
      label: 'Platform Revenue', data: stats.monthlyRevenue || Array(12).fill(0),
      borderColor: '#6C4CF1',
      backgroundColor: (ctx) => { const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, 'rgba(108,76,241,0.3)'); g.addColorStop(1, 'rgba(108,76,241,0)'); return g },
      fill: true, tension: 0.4, pointRadius: 0, borderWidth: 3,
    }],
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Admin Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Platform-wide overview and controls.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Users} label="Total Users" value={stats.totalUsers.toLocaleString()} delta="" tone="primary" index={0} />
<StatCard icon={Briefcase} label="Organizers" value={stats.totalOrganizers} delta="" tone="accent" index={1} />
<StatCard icon={CalendarDays} label="Total Events" value={stats.totalEvents} delta="" tone="success" index={2} />
<StatCard icon={Ticket} label="Bookings" value={stats.totalBookings.toLocaleString()} delta="" tone="amber" index={3} />
<StatCard icon={Wallet} label="Revenue" value={`NPR ${stats.totalRevenue.toLocaleString()}`} delta="" tone="primary" index={4} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Platform Revenue (Annual)</h3>
          <div className="h-64"><Line data={revenueData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148,163,184,0.15)' } } } }} /></div>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {activities.length === 0 ? <p className="text-xs text-slate-500">Live activity feed is not yet stored by the backend.</p> : activities.map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${a.tone === 'success' ? 'bg-emerald-500/10 text-emerald-500' : a.tone === 'warning' ? 'bg-amber-500/10 text-amber-500' : 'bg-primary-500/10 text-primary-500'}`}>
                  <a.icon size={14} />
                </div>
                <div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">{a.text}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-4">Pending Event Approvals</h3>
        <Card className="p-2 divide-y divide-slate-100 dark:divide-white/5">
          {pendingLoading ? (
  <p className="p-4 text-sm text-slate-500">Loading pending events...</p>
) : pendingError ? (
  <p className="p-4 text-sm text-red-500">{pendingError}</p>
) : pendingEvents.length === 0 ? (
  <p className="p-4 text-sm text-slate-500">No events awaiting approval.</p>
) : (
  pendingEvents.map((e) => (
    <div key={e.id} className="flex items-center gap-4 p-3">
      <img
        src={e.banner || '/placeholder-event.png'}
        alt={e.title}
        className="w-12 h-12 rounded-lg object-cover"
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-slate-800 dark:text-white truncate">
          {e.title}
        </p>
        <p className="text-xs text-slate-400">
          by {e.organizer?.name || 'Unknown organizer'}
        </p>
      </div>
      <Badge variant="warning">Pending</Badge>
    </div>
  ))
)}
        </Card>
      </div>
    </div>
  )
}
