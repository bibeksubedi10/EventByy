import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, Search } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

export default function ManageEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadEvents = () => api.get('/organizer/events').then((r) => setEvents(r.data.data || [])).catch((e) => setError(e.response?.data?.message || 'Could not load events. Check your API/database connection.')).finally(() => setLoading(false))
  useEffect(() => { loadEvents() }, [])
  const [query, setQuery] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const { toast } = useToast()

  const filtered = events.filter((e) => e.title.toLowerCase().includes(query.toLowerCase()))

  const confirmDelete = async () => {
    try { await api.delete(`/events/${toDelete.id}`); setEvents((ev) => ev.filter((e) => e.id !== toDelete.id)); toast(`"${toDelete.title}" was deleted.`, 'success'); setToDelete(null) }
    catch (e) { toast(e.response?.data?.message || 'Could not delete event.', 'error') }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Manage Events</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Create, edit, and track your events.</p>
        </div>
        <Button as={Link} to="/organizer/events/new" variant="primary" icon={Plus}>Create Event</Button>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your events..." className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border-none text-sm outline-none text-slate-700 dark:text-slate-100 placeholder:text-slate-400" />
      </div>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
      {loading && <p className="mb-4 text-sm text-slate-500">Loading events from server…</p>}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100 dark:border-white/10">
              <th className="p-4 font-semibold">Event</th>
              <th className="p-4 font-semibold">Date</th>
              <th className="p-4 font-semibold">Seats</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id} className="border-b border-slate-50 dark:border-white/5 last:border-0">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img src={e.banner} className="w-11 h-11 rounded-lg object-cover" />
                    <span className="font-medium text-slate-800 dark:text-white line-clamp-1 max-w-[220px]">{e.title}</span>
                  </div>
                </td>
                <td className="p-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{new Date(e.date).toLocaleDateString()}</td>
                <td className="p-4 text-slate-500 dark:text-slate-400">{e.seatLimit - e.availableSeats}/{e.seatLimit}</td>
                <td className="p-4"><Badge variant={e.status === 'sold-out' ? 'danger' : e.status === 'completed' ? 'neutral' : 'success'}>{e.status}</Badge></td>
                <td className="p-4">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button as={Link} to={`/events/${e.id}`} variant="ghost" size="sm" icon={Eye} />
                    <Button as={Link} to={`/organizer/events/${e.id}/edit`} variant="ghost" size="sm" icon={Pencil} />
                    <Button variant="ghost" size="sm" icon={Trash2} className="!text-red-500 hover:!bg-red-50" onClick={() => setToDelete(e)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center text-slate-400 py-16">No events found.</p>}
      </Card>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete event?">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Are you sure you want to delete "<strong>{toDelete?.title}</strong>"? This action cannot be undone and all associated bookings will be affected.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete Event</Button>
        </div>
      </Modal>
    </div>
  )
}
