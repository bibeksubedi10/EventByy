import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Ticket, Menu, X, Sun, Moon, Bell, LogOut, ChevronDown, Search,
} from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { useAuth } from '@/context/AuthContext'
import api from '@/lib/api'

export default function DashboardLayout({ navItems, roleLabel }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const { dark, toggle } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])

  // Real notifications for the bell icon (the backend replies { success, data })
  useEffect(() => {
    if (!user) return
    api.get('/notifications')
      .then((res) => setNotifications(res.data.data || []))
      .catch(() => {})
  }, [user])

  const unread = notifications.filter((n) => !n.isRead).length

  // Show the account's real role in the sidebar badge. The /app routes are
  // shared with organizers/admins, so a hardcoded "Attendee" label was wrong.
  const roleBadge = user?.role === 'organizer' ? 'Organizer' : user?.role === 'admin' ? 'Administrator' : roleLabel

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <Link to="/" className="flex items-center gap-2 px-2 mb-8">
        <div className=" keep-the-logo w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shrink-0">
          <Ticket size={18} className="text-white" />
        </div>
        <span className="font-display font-extrabold text-lg text-slate-800 dark:text-white">Event<span className="text-gradient">By</span></span>
      </Link>

      <div className="px-2 mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary-500 bg-primary-50 dark:bg-primary-500/10 px-2.5 py-1 rounded-md">{roleBadge}</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar pr-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-primary-50 dark:hover:bg-white/5 hover:text-primary-600 dark:hover:text-primary-300'
              }`
            }
            onClick={() => setSidebarOpen(false)}
          >
            <item.icon size={17} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={() => { logout(); navigate('/') }}
        className="mt-4 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10"
      >
        <LogOut size={17} /> Log out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-bg dark:bg-[#0B0A14]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 p-4 sticky top-0 h-screen">
        <div className="glass rounded-2xl p-4 w-full">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 24 }}
              className="fixed left-0 top-0 h-screen w-72 z-50 p-4 lg:hidden"
            >
              <div className="glass-strong rounded-2xl p-4 h-full">
                <SidebarContent />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 px-4 sm:px-6 pt-4">
          <div className="glass-strong rounded-2xl px-4 sm:px-5 py-3 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <button className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300" onClick={() => setSidebarOpen(true)}>
                <Menu size={20} />
              </button>
              <div className="relative hidden sm:block w-64">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input placeholder="Search..." className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-sm outline-none focus:border-primary-400 text-slate-700 dark:text-slate-200 placeholder:text-slate-400" />
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button onClick={toggle} className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10">
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <div className="relative">
                <button onClick={() => setNotifOpen((o) => !o)} className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 relative">
                  <Bell size={17} />
                  {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-accent-500 rounded-full" />}
                </button>
                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-80 glass-strong rounded-xl shadow-xl p-2 max-h-96 overflow-y-auto"
                    >
                      <p className="px-3 py-2 text-sm font-semibold text-slate-700 dark:text-white">Notifications</p>
                      {notifications.length === 0 && <p className="px-3 py-4 text-xs text-slate-400">No notifications yet.</p>}
                      {notifications.slice(0, 8).map((n) => (
                        <div key={n.id} className={`px-3 py-2.5 rounded-lg text-xs ${!n.isRead ? 'bg-primary-50 dark:bg-primary-500/10' : ''}`}>
                          <p className="text-slate-700 dark:text-slate-200">{n.message}</p>
                          <span className="text-slate-400">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <Link to="/app/profile" className="flex items-center gap-2 pl-1">
                <img src={user?.avatar} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-200 dark:ring-primary-500/30" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
