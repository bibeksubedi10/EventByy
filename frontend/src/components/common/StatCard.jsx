import { motion } from 'framer-motion'
import Card from '@/components/ui/Card'

export default function StatCard({ icon: Icon, label, value, delta, tone = 'primary', index = 0 }) {
  const toneClasses = {
    primary: 'bg-primary-500/10 text-primary-600 dark:text-primary-300',
    accent: 'bg-accent-500/10 text-accent-600 dark:text-accent-300',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  }
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card hover className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${toneClasses[tone]}`}>
            <Icon size={20} />
          </div>
          {delta && <span className={`text-xs font-semibold ${delta.startsWith('-') ? 'text-red-500' : 'text-emerald-500'}`}>{delta}</span>}
        </div>
        <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{value}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
      </Card>
    </motion.div>
  )
}
