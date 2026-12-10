import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Search, MapPin, Calendar, ArrowRight, Sparkles, Users, Ticket as TicketIcon,
  TrendingUp, ShieldCheck, Music, Laptop, Palette, Dumbbell, UtensilsCrossed,
  GraduationCap, Plus, Minus,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EventCard from '@/components/common/EventCard'
import SectionHeading from '@/components/common/SectionHeading'
import api from '@/lib/api'

const faqs = [
  { q: 'How do I book an event?', a: 'Create an attendee account, choose an upcoming event, select the ticket quantity, and follow the checkout steps.' },
  { q: 'How do I receive my ticket?', a: 'After a booking is confirmed, your booking history shows the booking reference and available digital ticket QR codes.' },
  { q: 'Can organizers create events?', a: 'Yes. Register as an organizer, submit an event for administrator approval, and manage its details from your organizer dashboard.' },
  { q: 'How is my ticket checked at the venue?', a: 'An authorized organizer or administrator scans the QR code or enters the ticket ID. A redeemed ticket cannot be used again.' },
]

const categoryIcons = { Music, Laptop, Palette, Dumbbell, UtensilsCrossed, GraduationCap }

export default function Landing() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [openFaq, setOpenFaq] = useState(0)

  // Real data from the backend (it replies { success, data } so the payload is res.data.data)
  const [featured, setFeatured] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [categories, setCategories] = useState([])
  const [counts, setCounts] = useState({ totalEvents: 0, totalUsers: 0, totalBookings: 0 })

  useEffect(() => {
    api.get('/events', { params: { featured: 'true', limit: 4 } })
      .then((res) => setFeatured(res.data.data || []))
      .catch(() => {})
    api.get('/events', { params: { sort: 'upcoming', limit: 8 } })
      .then((res) => setUpcoming(res.data.data || []))
      .catch(() => {})
    api.get('/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {})
    api.get('/events/stats/public')
      .then((res) => setCounts(res.data.data || {}))
      .catch(() => {})
  }, [])

  // Hero collage: use real banners when we have them, a placeholder while loading
  const heroPool = [...featured, ...upcoming]
  const heroImg = (i) => heroPool[i]?.banner || `https://picsum.photos/seed/eventby-hero-${i}/400/300`

  const stats = [
    { icon: TicketIcon, label: 'Events hosted', value: `${counts.totalEvents || 0}` },
    { icon: Users, label: 'Happy attendees', value: `${(counts.totalUsers || 0).toLocaleString()}` },
    { icon: TrendingUp, label: 'Tickets booked', value: `${(counts.totalBookings || 0).toLocaleString()}` },
    { icon: ShieldCheck, label: 'Ticket validation', value: 'QR-secured' },
  ]

  const handleSearch = (e) => {
    e.preventDefault()
    navigate(query ? `/events?q=${encodeURIComponent(query)}` : '/events')
  }

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden px-4 sm:px-6 pb-20 pt-8">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] gradient-primary opacity-20 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] bg-accent-400 opacity-20 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 text-xs font-semibold text-primary-600 dark:text-primary-300"
              >
                <Sparkles size={13} /> Discover and book events across Nepal
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-800 dark:text-white leading-[1.08] mb-6"
              >
                Discover events that <span className="hero-highlight">move you.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="text-lg text-slate-500 dark:text-slate-400 mb-8 max-w-lg"
              >
                From rooftop concerts in Kathmandu to lakeside jazz in Pokhara — book verified tickets with instant QR entry, no paper, no fraud.
              </motion.p>

              <motion.form
                initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                onSubmit={handleSearch}
                className="glass-strong rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2 shadow-lg mb-8"
              >
                <div className="relative flex-1">
                  <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search concerts, workshops, festivals..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-transparent outline-none text-sm text-slate-700 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" icon={ArrowRight} iconRight className="shrink-0">
                  Search Events
                </Button>
              </motion.form>

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="flex flex-wrap gap-x-8 gap-y-3">
                {stats.slice(0, 3).map((s) => (
                  <div key={s.label}>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{s.value}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: 4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.2, duration: 0.6 }}
              className="relative hidden lg:block"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4 pt-10">
                  <img src={heroImg(0)} className="rounded-2xl shadow-xl w-full h-56 object-cover" />
                  <img src={heroImg(1)} className="rounded-2xl shadow-xl w-full h-40 object-cover" />
                </div>
                <div className="space-y-4">
                  <img src={heroImg(2)} className="rounded-2xl shadow-xl w-full h-40 object-cover" />
                  <img src={heroImg(3)} className="rounded-2xl shadow-xl w-full h-56 object-cover" />
                </div>
              </div>
              <motion.div
                animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3 }}
                className="absolute top-4 -left-8 glass-strong rounded-xl p-3 shadow-xl flex items-center gap-2"
              >
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center"><ShieldCheck size={16} className="text-emerald-600" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">QR Verified</p>
                  <p className="text-[10px] text-slate-500">One-time QR validation</p>
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 3.5 }}
                className="absolute bottom-8 -right-6 glass-strong rounded-xl p-3 shadow-xl flex items-center gap-2"
              >
                <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center"><TicketIcon size={16} className="text-primary-600" /></div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">{counts.totalBookings.toLocaleString()} bookings</p>
                  <p className="text-[10px] text-slate-500">recorded on EventBy</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <SectionHeading eyebrow="Browse by interest" title="Popular categories" subtitle="Find exactly what you're in the mood for, from live music to marathons." center />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((c, i) => {
            const Icon = categoryIcons[c.icon] || Music
            return (
              <motion.button
                key={c.id}
                onClick={() => navigate(`/events?category=${encodeURIComponent(c.name)}`)}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className="glass rounded-2xl p-5 text-center hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center" style={{ backgroundColor: `${c.color}1A`, color: c.color }}>
                  <Icon size={22} />
                </div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{c.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{c.count} events</p>
              </motion.button>
            )
          })}
        </div>
      </section>

      {/* FEATURED EVENTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between mb-10">
          <SectionHeading eyebrow="Handpicked for you" title="Featured events" className="mb-0" />
          <Link to="/events" className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-primary-600 dark:text-primary-300 hover:gap-2.5 transition-all">
            View all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
        </div>
      </section>

      {/* STATS BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="gradient-primary rounded-3xl p-10 sm:p-14 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_60%)]" />
          <div className="grid sm:grid-cols-4 gap-8 relative">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3">
                  <s.icon size={22} className="text-white" />
                </div>
                <p className="text-3xl font-extrabold text-white">{s.value}</p>
                <p className="text-sm text-white/70 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between mb-10">
          <SectionHeading eyebrow="Don't miss out" title="Upcoming events" className="mb-0" />
          <Link to="/events?filter=upcoming" className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-primary-600 dark:text-primary-300 hover:gap-2.5 transition-all">
            View all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {upcoming.map((e, i) => (
            <div key={e.id} className="min-w-[280px] sm:min-w-0">
              <EventCard event={e} index={i} />
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden p-10 sm:p-16 text-center bg-slate-900 dark:bg-black"
        >
          <div className="absolute -top-20 -right-20 w-80 h-80 gradient-primary opacity-30 blur-3xl rounded-full" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-accent-500 opacity-20 blur-3xl rounded-full" />
          <div className="relative">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mb-4">Ready to host your own event?</h2>
            <p className="text-slate-400 max-w-lg mx-auto mb-8">Create your event, manage ticket capacity, and validate attendee entry with QR codes.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button as={Link} to="/register" variant="primary" size="lg" icon={Sparkles}>Become an Organizer</Button>
              <Button as={Link} to="/events" variant="glass" size="lg" className="!text-white">Explore Events</Button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* FAQ */}
      <section id="faqs" className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
        <SectionHeading eyebrow="Questions?" title="Frequently asked questions" center />
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <Card key={i} className="p-0 overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                className="w-full flex items-center justify-between px-5 py-4 text-left"
              >
                <span className="font-semibold text-sm text-slate-700 dark:text-slate-200">{f.q}</span>
                {openFaq === i ? <Minus size={16} className="text-primary-500 shrink-0" /> : <Plus size={16} className="text-slate-400 shrink-0" />}
              </button>
              <motion.div
                initial={false}
                animate={{ height: openFaq === i ? 'auto' : 0, opacity: openFaq === i ? 1 : 0 }}
                className="overflow-hidden"
              >
                <p className="px-5 pb-4 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.a}</p>
              </motion.div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
