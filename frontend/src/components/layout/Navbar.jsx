import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Sun, Moon, Search, Bell, Ticket, ChevronDown, LogOut, LayoutDashboard, User as UserIcon } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/ui/Button'


const links = [
  { to: '/events', label: 'Explore Events' },
  { to: '/#categories', label: 'Categories', section: 'categories' },
  { to: '/#about', label: 'About', section: 'about' },
]


export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { dark, toggle } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

const handleSectionClick = (section) => {
  setOpen(false)

  if (location.pathname !== '/') {
    navigate('/', { state: { scrollTo: section } })
  } else {
    document.getElementById(section)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }
}

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.role === 'organizer' ? '/organizer' : '/app'

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', damping: 20, stiffness: 100 }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'py-2' : 'py-4'}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className={`glass-strong rounded-2xl flex items-center justify-between px-4 sm:px-6 transition-all duration-300 ${scrolled ? 'py-2.5 shadow-lg' : 'py-3.5'}`}>
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className=" keep-logo-color w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-md shadow-primary-500/30">
              <Ticket size={18} className="text-white" />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-slate-800 dark:text-white">Event<span className="text-gradient">By</span></span>
          </Link>

         
<nav className="hidden lg:flex items-center gap-1">
  {links.map((l) => (
    <Link
      key={l.to}
      to={l.section ? '/' : l.to}
      onClick={(e) => {
        if (l.section) {
          e.preventDefault()
          handleSectionClick(l.section)
        }
      }}
      className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-300 hover:bg-primary-50 dark:hover:bg-white/5 transition-colors"
    >
      {l.label}
    </Link>
  ))}
</nav>

          <div className="hidden lg:flex items-center gap-2">
            <button onClick={() => navigate('/events')} className="p-2.5 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors" aria-label="Search">
              <Search size={18} />
            </button>
            <button onClick={toggle} className="p-2.5 rounded-xl text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors" aria-label="Toggle dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {user ? (
              <div className="relative">
                <button onClick={() => setProfileOpen((o) => !o)} className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
                  <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-200 dark:ring-primary-500/30" />
                  <ChevronDown size={14} className="text-slate-400" />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-56 glass-strong rounded-xl shadow-xl p-2"
                    >
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-white/10 mb-1">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{user.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user.role}</p>
                      </div>
                      <Link to={dashboardPath} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-white/10">
                        <LayoutDashboard size={15} /> Dashboard
                      </Link>
                      <Link to="/app/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-white/10">
                        <UserIcon size={15} /> Profile
                      </Link>
                      <button
                        onClick={() => { logout(); setProfileOpen(false); navigate('/') }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10"
                      >
                        <LogOut size={15} /> Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-1">
                <Button as={Link} to="/login" variant="ghost" size="sm">Log in</Button>
                <Button as={Link} to="/register" variant="primary" size="sm">Sign up</Button>
              </div>
            )}
          </div>

          <button className="lg:hidden p-2 text-slate-600 dark:text-slate-200" onClick={() => setOpen((o) => !o)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden glass-strong rounded-2xl mt-2 overflow-hidden"
            >
              <div className="p-4 flex flex-col gap-1">
                {links.map((l) => (
                  <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-white/10 text-sm font-medium">
                    {l.label}
                  </Link>
                ))}
                <div className="h-px bg-slate-200 dark:bg-white/10 my-2" />
                {user ? (
                  <>
                    <Link to={dashboardPath} onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300">Dashboard</Link>
                    <button onClick={() => { logout(); setOpen(false); navigate('/') }} className="px-3 py-2.5 rounded-lg text-sm font-medium text-accent-600 text-left">Log out</button>
                  </>
                ) : (
                  <div className="flex gap-2 px-3 pt-1">
                    <Button as={Link} to="/login" variant="outline" size="sm" className="flex-1" onClick={() => setOpen(false)}>Log in</Button>
                    <Button as={Link} to="/register" variant="primary" size="sm" className="flex-1" onClick={() => setOpen(false)}>Sign up</Button>
                  </div>
                )}
                <button onClick={toggle} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300">
                  {dark ? <Sun size={16} /> : <Moon size={16} />} Toggle theme
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  )
}
