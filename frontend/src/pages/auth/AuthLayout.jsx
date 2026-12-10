import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Ticket, ShieldCheck, QrCode, Sparkles } from 'lucide-react'

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="relative hidden lg:flex flex-col justify-between p-12 gradient-primary overflow-hidden">
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent-400/30 rounded-full blur-3xl" />
        <Link to="/" className="flex items-center gap-2 relative z-10">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <Ticket size={18} className="text-white" />
          </div>
          <span className="font-display font-extrabold text-xl text-white">EventBy</span>
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-md">
          <h2 className="font-display text-4xl font-extrabold text-white leading-tight mb-4">Every great event starts with a ticket.</h2>
          <p className="text-white/70">Join thousands of Nepali event-goers and organizers already using EventBy for secure, QR-verified ticketing.</p>
          <div className="flex gap-4 mt-8">
            {[[ShieldCheck, 'Fraud-proof QR'], [QrCode, 'Instant tickets'], [Sparkles, 'Live seat tracking']].map(([Icon, label]) => (
              <div key={label} className="glass rounded-xl p-3 flex-1 text-center bg-white/10 border-white/20">
                <Icon size={18} className="text-white mx-auto mb-1.5" />
                <p className="text-[11px] text-white/80 leading-tight">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <p className="text-white/50 text-xs relative z-10">© 2026 EventBy. Gandaki University BIT Project.</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12 bg-bg dark:bg-[#0B0A14]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Ticket size={18} className="text-white" />
            </div>
            <span className="font-display font-extrabold text-xl text-slate-800 dark:text-white">EventBy</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-2">{title}</h1>
          {subtitle && <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">{subtitle}</p>}
          {children}
        </motion.div>
      </div>
    </div>
  )
}
