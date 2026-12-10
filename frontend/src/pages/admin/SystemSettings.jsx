import { Globe, Mail, ShieldCheck, Database, Image, Wallet } from 'lucide-react'
import Card from '@/components/ui/Card'

const settings = [
  { icon: Globe, title: 'Frontend / API origins', detail: 'Configure CLIENT_URL in backend/.env and VITE_API_URL in frontend/.env for your deployed domains.' },
  { icon: Database, title: 'Database connection', detail: 'Configure DATABASE_URL in backend/.env. Apply committed Prisma migrations before starting the API.' },
  { icon: ShieldCheck, title: 'Authentication secret', detail: 'Set a long, random JWT_SECRET and never expose backend environment variables to the browser.' },
  { icon: Image, title: 'Event banner storage', detail: 'Current uploads are saved to backend/uploads/events. Use durable shared storage for production hosts with ephemeral disks.' },
  { icon: Mail, title: 'Email delivery', detail: 'Password reset and email verification are not configured for real delivery yet. Do not represent OTPs as sent until an email provider is connected.' },
  { icon: Wallet, title: 'Payment provider', detail: 'The existing payment flow is intentionally unchanged. Verify its real provider credentials and callbacks separately before accepting live payments.' },
]

export default function SystemSettings() {
  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">System Settings</h1><p className="text-slate-500 dark:text-slate-400 mt-1">Production configuration is managed securely through environment variables, not browser-editable settings.</p></div>
      <div className="space-y-4">{settings.map(({ icon: Icon, title, detail }) => <Card key={title} className="p-5 flex gap-4"><div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0"><Icon size={19}/></div><div><h3 className="font-bold text-slate-800 dark:text-white">{title}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{detail}</p></div></Card>)}</div>
    </div>
  )
}
