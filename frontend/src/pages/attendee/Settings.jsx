import { Sun, Moon, Bell, Lock, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useTheme } from '@/context/ThemeContext'

function Toggle({ checked, onChange }) {
  return <button type="button" aria-pressed={checked} aria-label="Toggle dark mode" onClick={() => onChange(!checked)} className={`w-11 h-6 rounded-full transition-colors relative ${checked ? 'bg-primary-500' : 'bg-slate-200 dark:bg-white/10'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} /></button>
}

export default function Settings() {
  const { dark, toggle } = useTheme()
  return (
    <div className="max-w-2xl space-y-6">
      <div><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">Settings</h1><p className="text-slate-500 dark:text-slate-400">Manage your preferences and account security.</p></div>
      <Card className="p-6"><h3 className="font-bold text-slate-800 dark:text-white mb-4">Appearance</h3><div className="flex items-center justify-between"><div className="flex items-center gap-3">{dark ? <Moon size={18} className="text-primary-500" /> : <Sun size={18} className="text-primary-500" />}<div><p className="text-sm font-medium text-slate-700 dark:text-slate-200">Dark mode</p><p className="text-xs text-slate-400">Switch between light and dark themes</p></div></div><Toggle checked={dark} onChange={toggle} /></div></Card>
      <Card className="p-6"><h3 className="font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2"><Bell size={16} /> Notifications</h3><p className="text-sm text-slate-500 dark:text-slate-400">Booking confirmations and event notices are available in your in-app Notifications page. Email and push delivery are not configured on this server yet.</p></Card>
      <Card className="p-6"><h3 className="font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2"><Lock size={16} /> Security</h3><p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Password recovery is unavailable until a secure email reset flow is configured. You can still sign in with your current password.</p><Link to="/forgot-password"><Button variant="outline" size="sm">Password recovery status</Button></Link></Card>
      <Card className="p-6 border border-amber-100 dark:border-amber-500/20"><h3 className="font-bold text-amber-600 mb-2 flex items-center gap-2"><ShieldAlert size={16} /> Account management</h3><p className="text-sm text-slate-500 dark:text-slate-400">Self-service account deletion is not implemented. Contact the platform administrator if your account needs to be removed.</p></Card>
    </div>
  )
}
