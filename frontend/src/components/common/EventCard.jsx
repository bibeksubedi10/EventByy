import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Star, Heart } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import { useState, useEffect } from 'react'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

export default function EventCard({ event, index = 0, initialWishlisted = false, onWishlistChange }) {
  const [wishlisted, setWishlisted] = useState(initialWishlisted)
  const [savingWishlist, setSavingWishlist] = useState(false)
  const { user } = useAuth()
  const { toast } = useToast()
  const date = new Date(event.date)

  useEffect(() => { setWishlisted(initialWishlisted) }, [initialWishlisted])

  const toggleWishlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) { toast('Sign in to save events to your wishlist.', 'error'); return }
    if (savingWishlist) return
    setSavingWishlist(true)
    try {
      if (wishlisted) await api.delete(`/users/me/wishlist/${event.id}`)
      else await api.post(`/users/me/wishlist/${event.id}`)
      const next = !wishlisted
      setWishlisted(next)
      onWishlistChange?.(next)
      toast(next ? 'Added to your wishlist.' : 'Removed from your wishlist.', 'success')
    } catch (err) { toast(err.response?.data?.message || 'Could not update wishlist.', 'error') }
    finally { setSavingWishlist(false) }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: (index % 6) * 0.05 }}
      whileHover={{ y: -6 }}
      className="group rounded-2xl overflow-hidden glass shadow-sm hover:shadow-xl transition-shadow duration-300"
    >
      <Link to={`/events/${event.id}`} className="block">
        <div className="relative h-44 overflow-hidden">
          <img src={event.banner} alt={event.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex gap-1.5">
            {event.featured && <Badge variant="accent">Featured</Badge>}
            {event.status === 'sold-out' && <Badge variant="danger">Sold Out</Badge>}
            {event.popular && event.status !== 'sold-out' && <Badge variant="primary">Popular</Badge>}
          </div>
          <button
            onClick={toggleWishlist} disabled={savingWishlist} aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          >
            <Heart size={15} className={wishlisted ? 'fill-accent-500 text-accent-500' : 'text-slate-500'} />
          </button>
          <div className="absolute bottom-3 left-3 glass-strong rounded-lg px-2.5 py-1 text-center leading-none">
            <p className="text-[10px] font-bold text-accent-500 uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</p>
            <p className="text-sm font-extrabold text-slate-800 dark:text-white">{date.getDate()}</p>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-primary-500">{event.category}</span>
            {event.rating ? (
              <div className="flex items-center gap-1 text-xs text-amber-500 font-semibold">
                <Star size={12} className="fill-amber-400 text-amber-400" /> {event.rating}
              </div>
            ) : null}
          </div>
          <h3 className="font-bold text-slate-800 dark:text-white leading-snug line-clamp-2 mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-300 transition-colors">
            {event.title}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/10">
            <span className="font-bold text-slate-800 dark:text-white text-sm">
              {event.price === 0 ? 'Free' : `NPR ${event.price.toLocaleString()}`}
            </span>
            <span className="text-xs text-slate-400">{event.availableSeats} seats left</span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
