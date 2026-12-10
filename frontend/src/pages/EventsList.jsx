import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, MapPin, Calendar, X } from 'lucide-react'
import EventCard from '@/components/common/EventCard'
import Pagination from '@/components/common/Pagination'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import api from '@/lib/api'

const PAGE_SIZE = 9
// Cities shown in the Location filter (the backend matches them against the event venue text)
const venuesList = ['Kathmandu', 'Pokhara', 'Chitwan', 'Patan']

export default function EventsList() {
  const [params, setParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState(params.get('category') || '')
  const [location, setLocation] = useState('')
  const [maxPrice, setMaxPrice] = useState(3000)
  const [sort, setSort] = useState(params.get('filter') || 'newest')
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)

  const [events, setEvents] = useState([])
  const [categories, setCategories] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Category buttons come from the database
  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {})
  }, [])

  // Re-fetch whenever a filter, the sort order or the page changes.
  // The server does the filtering/sorting/paging; it replies { success, data, pagination }.
  useEffect(() => {
    setLoading(true)
    const query_ = {
      q: query || undefined,
      category: category || undefined,
      location: location || undefined,
      maxPrice: maxPrice < 3000 ? maxPrice : undefined, // 3000 on the slider means "no limit"
      sort,
      page,
      limit: PAGE_SIZE,
    }
    // Wait briefly while the user is typing in the search box
    const t = setTimeout(() => {
      api.get('/events', { params: query_ })
        .then((res) => {
          setEvents(res.data.data || [])
          setTotal(res.data.pagination?.total || 0)
          setTotalPages(Math.max(1, res.data.pagination?.totalPages || 1))
        })
        .catch(() => { setEvents([]); setTotal(0); setTotalPages(1) })
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query, category, location, maxPrice, sort, page])

  const paged = events

  const clearFilters = () => { setQuery(''); setCategory(''); setLocation(''); setMaxPrice(3000); setSort('newest'); setPage(1) }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-800 dark:text-white mb-2">Explore Events</h1>
        <p className="text-slate-500 dark:text-slate-400">{total} events found{category ? ` in ${category}` : ''}</p>
      </div>

      <div className="glass-strong rounded-2xl p-3 flex flex-col sm:flex-row gap-2 mb-6 sticky top-24 z-20 shadow-sm">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            placeholder="Search events by name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-sm outline-none focus:border-primary-400 text-slate-700 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} className="px-4 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-sm text-slate-700 dark:text-slate-100 outline-none">
          <option value="newest">Newest</option>
          <option value="upcoming">Upcoming</option>
          <option value="popular">Popular</option>
          <option value="price-low">Price: Low to High</option>
          <option value="price-high">Price: High to Low</option>
        </select>
        <Button variant="outline" size="md" icon={SlidersHorizontal} onClick={() => setShowFilters((s) => !s)}>Filters</Button>
      </div>

      {showFilters && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="glass rounded-2xl p-5 mb-8 overflow-hidden">
          <div className="grid sm:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Category</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { setCategory(''); setPage(1) }} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${!category ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}>All</button>
                {categories.map((c) => (
                  <button key={c.id} onClick={() => { setCategory(c.name); setPage(1) }} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${category === c.name ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}>{c.name}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Location</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { setLocation(''); setPage(1) }} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${!location ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}>All</button>
                {venuesList.map((v) => (
                  <button key={v} onClick={() => { setLocation(v); setPage(1) }} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${location === v ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}><MapPin size={11} />{v}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Max price: {maxPrice === 3000 ? 'NPR 3,000+' : `NPR ${maxPrice}`}</p>
              <input type="range" min={0} max={3000} step={100} value={maxPrice} onChange={(e) => { setMaxPrice(Number(e.target.value)); setPage(1) }} className="w-full accent-primary-500" />
            </div>
          </div>
          <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-accent-600 mt-4"><X size={13} /> Clear all filters</button>
        </motion.div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}
        </div>
      ) : paged.length === 0 ? (
        <div className="text-center py-20">
          <Calendar size={40} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500 dark:text-slate-400">No events match your filters.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>Clear filters</Button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {paged.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  )
}
