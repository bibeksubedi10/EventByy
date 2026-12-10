import { useState, useEffect } from 'react'
import { CheckCircle2, Info, Tag, Bell } from 'lucide-react'
import Card from '@/components/ui/Card'
import api from '@/lib/api'

const icons = { success: CheckCircle2, info: Info, promo: Tag }
const colors = {
  success: 'text-emerald-500 bg-emerald-500/10',
  info: 'text-primary-500 bg-primary-500/10',
  promo: 'text-accent-500 bg-accent-500/10',
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/notifications')
      .then((r) => setNotifications(r.data?.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">
        Notifications
      </h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">
        Stay updated on your bookings and events.
      </p>

      {loading && (
        <p className="text-sm text-slate-400 text-center py-10">Loading...</p>
      )}

      {!loading && notifications.length === 0 && (
        <Card className="p-10 text-center">
          <Bell size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-400">No notifications yet.</p>
        </Card>
      )}

      {!loading && notifications.length > 0 && (
        <Card className="p-2 divide-y divide-slate-100 dark:divide-white/5">
          {notifications.map((n) => {
            const Icon = icons[n.type] || Bell
            return (
              <div
                key={n.id}
                className={`flex items-start gap-3 p-4 rounded-xl ${
                  !n.isRead ? 'bg-primary-50/50 dark:bg-primary-500/5' : ''
                }`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colors[n.type] || colors.info}`}>
                  <Icon size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-700 dark:text-slate-200">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {n.createdAt
                      ? new Date(n.createdAt).toLocaleString('en-NP', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : ''}
                  </p>
                </div>
                {!n.isRead && (
                  <span className="w-2 h-2 rounded-full bg-accent-500 mt-2 shrink-0" />
                )}
              </div>
            )
          })}
        </Card>
      )}
    </div>
  )
}
