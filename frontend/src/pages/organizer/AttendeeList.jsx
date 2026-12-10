import { useState, useEffect } from 'react'
import { Search, Download, CheckCircle2, XCircle } from 'lucide-react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import api from '@/lib/api'

export default function AttendeeList() {
  const [query, setQuery] = useState('')
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { api.get('/organizer/attendees').then(r => setBookings(r.data.data || [])).catch(e => setError(e.response?.data?.message || 'Could not load attendee list.')) }, [])
  const filtered = bookings.filter((b) => b.user.name.toLowerCase().includes(query.toLowerCase()) || b.event.title.toLowerCase().includes(query.toLowerCase()))

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Attendee List</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Everyone who booked tickets to your events.</p>
        </div>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search attendee or event..." className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border-none text-sm outline-none text-slate-700 dark:text-slate-100 placeholder:text-slate-400" />
      </div>

      {error && <p className="mb-3 text-sm text-red-500">{error}</p>}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100 dark:border-white/10">
              <th className="p-4 font-semibold">Attendee</th>
              <th className="p-4 font-semibold">Event</th>
              <th className="p-4 font-semibold">Tickets</th>
              <th className="p-4 font-semibold">Amount</th>
              <th className="p-4 font-semibold">Entry Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 20).map((b) => (
              <tr key={b.id} className="border-b border-slate-50 dark:border-white/5 last:border-0">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img src={b.user.avatar} className="w-9 h-9 rounded-full object-cover" />
                    <div>
                      <p className="font-medium text-slate-800 dark:text-white">{b.user.name}</p>
                      <p className="text-xs text-slate-400">{b.user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">{b.event.title}</td>
                <td className="p-4 text-slate-500 dark:text-slate-400">{b.quantity}</td>
                <td className="p-4 text-slate-500 dark:text-slate-400">NPR {b.totalAmount.toLocaleString()}</td>
                <td className="p-4">
                  {b.tickets.some((t) => t.isUsed) ? (
                    <Badge variant="success"><CheckCircle2 size={11} /> Checked in</Badge>
                  ) : (
                    <Badge variant="neutral"><XCircle size={11} /> Not arrived</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
