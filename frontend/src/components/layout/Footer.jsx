import { Link } from 'react-router-dom'
import { Ticket, Globe, AtSign, Video, MessageCircle, Mail, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '@/context/ToastContext'

const columns = [
  { title: 'Explore', links: [['Browse Events', '/events'], ['Categories', '/#categories'], ['Popular Events', '/events?filter=popular'], ['Upcoming Events', '/events?filter=upcoming']] },
  { title: 'Organizers', links: [['Create an Event', '/register'], ['Organizer Dashboard', '/organizer'], ['Pricing', '/#'], ['Success Stories', '/#'] ] },
  { title: 'Company', links: [['About EventBy', '/#about'], ['Careers', '/#'], ['Blog', '/#'], ['Contact Us', '/#'] ] },
  { title: 'Support', links: [['Help Center', '/#faqs'], ['FAQs', '/#faqs'], ['Terms of Service', '/#'], ['Privacy Policy', '/#'] ] },
]

export default function Footer() {
  const [email, setEmail] = useState('')
  const { toast } = useToast()

  return (
    <footer className="relative mt-24 pt-20 pb-8 overflow-hidden bg-slate-900 dark:bg-black text-slate-300">
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] gradient-primary opacity-20 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative">
        <div id="newsletter" className="glass-strong rounded-3xl p-8 sm:p-12 mb-16 grid md:grid-cols-2 gap-8 items-center bg-white/5">
          <div>
            <h3 className="text-2xl sm:text-3xl font-display font-bold text-white mb-2">Never miss an event.</h3>
            <p className="text-slate-400 text-sm">Get curated recommendations and early-bird ticket alerts straight to your inbox.</p>
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); if (!email) return; toast('Subscribed! Check your inbox for confirmation.', 'success'); setEmail('') }}
            className="flex gap-2 flex-col sm:flex-row"
          >
            <div className="relative flex-1">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email" required placeholder="you@example.com"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white/10 border border-white/10 text-white placeholder:text-slate-500 outline-none focus:border-primary-400 text-sm"
              />
            </div>
            <button type="submit" className="gradient-primary text-white font-semibold px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-primary-500/30 hover:opacity-90 transition-opacity text-sm">
              Subscribe <ArrowRight size={15} />
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 pb-12 border-b border-white/10">
          <div className="col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
                <Ticket size={18} className="text-white" />
              </div>
              <span className="font-display font-extrabold text-xl text-white">Event<span className="text-gradient">By</span></span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed mb-5 max-w-xs">
              Nepal's home-grown platform for discovering, booking, and hosting unforgettable events — from college fests to concerts.
            </p>
            <div className="flex gap-2">
              {[Globe, AtSign, MessageCircle, Video].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 rounded-lg bg-white/5 hover:bg-primary-500/20 flex items-center justify-center transition-colors">
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-white font-semibold text-sm mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href} className="text-sm text-slate-400 hover:text-primary-300 transition-colors">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <p>© 2026 EventBy. A Gandaki University BIT student project. All rights reserved.</p>
          <p>Made in Pokhara & Kathmandu, Nepal 🇳🇵</p>
        </div>
      </div>
    </footer>
  )
}
