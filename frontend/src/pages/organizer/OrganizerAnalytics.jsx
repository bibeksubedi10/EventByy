import { useEffect, useState } from 'react'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js'
import Card from '@/components/ui/Card'
import api from '@/lib/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler)

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function OrganizerAnalytics() {
  const [stats, setStats] = useState({ monthlyRevenue: Array(12).fill(0), bookings: 0, revenue: 0 })
  const [events, setEvents] = useState([])
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { Promise.all([api.get('/organizer/stats'), api.get('/organizer/events'), api.get('/categories')]).then(([s,e,c]) => { setStats(s.data.data || {}); setEvents(e.data.data || []); setCategories(c.data.data || []) }).catch(err => setError(err.response?.data?.message || 'Could not load live analytics.')) }, [])
  const bookingsData = {
    labels: months,
    datasets: [{ label: 'Bookings', data: Array(12).fill(0), backgroundColor: '#6C4CF1', borderRadius: 6, maxBarThickness: 26 }],
  }

  const revenueData = {
    labels: months,
    datasets: [{
      label: 'Revenue', data: stats.monthlyRevenue || Array(12).fill(0),
      borderColor: '#FF6B6B', backgroundColor: 'rgba(255,107,107,0.12)', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 3,
    }],
  }

  const attendanceData = {
    labels: events.slice(0, 6).map((e) => e.title.split(' ').slice(0, 2).join(' ')),
    datasets: [{ data: events.slice(0, 6).map((e) => e.seatLimit - e.availableSeats), backgroundColor: ['#6C4CF1', '#8B6EF2', '#FF6B6B', '#F59E0B', '#22C55E', '#4B9DFF'], borderWidth: 0 }],
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Deep dive into your events' performance.</p>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      <p className="text-sm text-slate-500">Confirmed bookings: {stats.bookings || 0} · Revenue: NPR {Number(stats.revenue || 0).toLocaleString()}</p>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Monthly Bookings</h3>
          <div className="h-64"><Bar data={bookingsData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148,163,184,0.15)' } } } }} /></div>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Daily Revenue Trend</h3>
          <div className="h-64"><Line data={revenueData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148,163,184,0.15)' } } } }} /></div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Attendance by Event</h3>
          <div className="h-64"><Bar data={attendanceData} options={{ indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(148,163,184,0.15)' } }, y: { grid: { display: false } } } }} /></div>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Category Split</h3>
          <div className="h-56 flex items-center justify-center">
            <Doughnut data={{ labels: categories.map((c) => c.name), datasets: [{ data: categories.map((c) => c.count), backgroundColor: categories.map((c) => c.color), borderWidth: 0 }] }} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 10 } } } } }} />
          </div>
        </Card>
      </div>
    </div>
  )
}
