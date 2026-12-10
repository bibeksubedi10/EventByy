import EventCard from '@/components/common/EventCard'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Heart } from 'lucide-react'

export default function Wishlist() {
  const [wishlisted, setWishlisted] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/users/me/wishlist')
      .then((r) => setWishlisted(r.data.data || []))
      .catch((e) => setError(e.response?.data?.message || 'Could not load your saved events. Please sign in again.'))
      .finally(() => setLoading(false))
  }, [])
  const remove = (eventId) => setWishlisted((items) => items.filter((event) => event.id !== eventId))
  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">My Wishlist</h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">Events you have saved for later.</p>
      {loading && <p className="py-10 text-center text-slate-500">Loading saved events…</p>}
      {error && <p role="alert" className="py-8 text-center text-red-500">{error}</p>}
      {!loading && !error && wishlisted.length === 0 && <div className="py-16 text-center"><Heart className="mx-auto mb-3 text-slate-400" size={32}/><p className="font-semibold text-slate-700 dark:text-slate-200">Your wishlist is empty</p><p className="text-sm text-slate-500 mt-1">Save events using the heart icon to find them here.</p></div>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{wishlisted.map((e, i) => <EventCard key={e.id} event={e} index={i} initialWishlisted onWishlistChange={(added) => { if (!added) remove(e.id) }} />)}</div>
    </div>
  )
}
