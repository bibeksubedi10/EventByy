import { useEffect, useState } from 'react'
import { Download, FileText, TrendingUp, Wallet, Users } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

const reportTypes = [
  { icon: Wallet, title: 'Revenue Report', type: 'revenue', desc: 'Confirmed booking revenue totals by calendar month.' },
  { icon: Users, title: 'User Growth Report', type: 'users', desc: 'Actual monthly account signups and organizer registrations.' },
  { icon: TrendingUp, title: 'Booking Trends Report', type: 'bookings', desc: 'Confirmed booking counts and cancellations by calendar month.' },
  { icon: FileText, title: 'Event Performance Report', type: 'events', desc: 'Real booking, ticket quantity, status and revenue totals for each event.' },
]

export default function Reports() {
  const { toast } = useToast()
  const [stats, setStats] = useState({ totalRevenue: 0, totalBookings: 0, totalUsers: 0, totalEvents: 0 })
  const [error, setError] = useState('')
  const [reportData, setReportData] = useState(null)
  useEffect(() => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/reports')])
      .then(([summary, reports]) => {
        const d = summary.data.data || {}
        setStats({ totalRevenue: Number(d.totalRevenue || 0), totalBookings: Number(d.totalBookings || 0), totalUsers: Number(d.totalUsers || 0), totalEvents: Number(d.totalEvents || 0) })
        setReportData(reports.data.data || null)
      })
      .catch((e) => setError(e.response?.data?.message || 'Log in as admin and connect the database to load live reports.'))
  }, [])
  const exportReport = (type, title) => {
    if (!reportData) { toast('Live report data is not loaded yet.', 'error'); return }
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    let rows
    if (type === 'revenue') rows = [['Month', 'Confirmed revenue (NPR)'], ...months.map((month, i) => [month, reportData.revenueByMonth?.[i] || 0])]
    else if (type === 'users') rows = [['Month', 'New users', 'New organizers'], ...months.map((month, i) => [month, reportData.userGrowth?.[i] || 0, reportData.organizersByMonth?.[i] || 0])]
    else if (type === 'bookings') rows = [['Month', 'Confirmed bookings', 'Cancelled bookings'], ...months.map((month, i) => [month, reportData.bookingsByMonth?.[i] || 0, reportData.cancellationsByMonth?.[i] || 0])]
    else rows = [['Event ID', 'Event', 'Category', 'Status', 'Bookings', 'Tickets booked', 'Revenue (NPR)'], ...(reportData.eventPerformance || []).map((event) => [event.id, event.title, event.category, event.status, event.bookings, event.ticketsBooked, event.revenue])]
    const csv = rows.map((row) => row.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a'); a.href = url; a.download = `${title.toLowerCase().replaceAll(' ', '-')}-${reportData.year}.csv`; a.click(); URL.revokeObjectURL(url)
    toast(`${title} CSV downloaded.`, 'success')
  }
  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">Reports</h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">Generate and export platform-wide reports.</p>

      <div className="grid sm:grid-cols-2 gap-5 mb-8">
        {reportTypes.map((r) => (
          <Card key={r.title} className="p-5 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary-500/10 text-primary-600 flex items-center justify-center shrink-0"><r.icon size={20} /></div>
            <div className="flex-1">
              <p className="font-bold text-slate-800 dark:text-white text-sm mb-1">{r.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{r.desc}</p>
              <Button variant="outline" size="sm" icon={Download} onClick={() => exportReport(r.type, r.title)}>Export CSV</Button>
            </div>
          </Card>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
      <Card className="p-6">
        <h3 className="font-bold text-slate-800 dark:text-white mb-4">Platform Summary — Live database totals</h3>
        <div className="grid sm:grid-cols-4 gap-4 text-center">
          <div><p className="text-2xl font-extrabold text-slate-800 dark:text-white">NPR {(stats.totalRevenue / 100000).toFixed(1)}L</p><p className="text-xs text-slate-400">Total Revenue</p></div>
          <div><p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.totalBookings.toLocaleString()}</p><p className="text-xs text-slate-400">Total Bookings</p></div>
          <div><p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.totalUsers.toLocaleString()}</p><p className="text-xs text-slate-400">Total Users</p></div>
          <div><p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.totalEvents}</p><p className="text-xs text-slate-400">Total Events</p></div>
        </div>
      </Card>
    </div>
  )
}
