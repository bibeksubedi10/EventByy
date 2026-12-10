
import { useEffect, useState } from 'react'
import { Check, X, Eye } from 'lucide-react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

export default function ApproveEvents() {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const { toast } = useToast()

  useEffect(() => {
    api.get('/admin/events/pending')
      .then((response) => {
        setPending(response.data.data || [])
      })
      .catch((error) => {
        console.error('Failed to load pending events:', error)
        setError('Could not load events. Please refresh or log in again.')
      })
      .finally(() => setLoading(false))
  }, [])

  const act = async (id, decision) => {
    try {
      setProcessingId(id)

      await api.patch(`/admin/events/${id}/review`, { decision })

      setPending((current) => current.filter((event) => event.id !== id))

      toast(
        decision === 'approved'
          ? 'Event approved and published.'
          : 'Event rejected.',
        decision === 'approved' ? 'success' : 'error'
      )
    } catch (error) {
      console.error('Failed to review event:', error)
      toast('Could not update event. Please try again.', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">
        Approve Events
      </h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">
        Review new events submitted by organizers before they go live.
      </p>

      {loading ? (
        <p className="text-slate-500">Loading pending events...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : pending.length === 0 ? (
        <Card className="p-6 text-center text-slate-500">
          No events are awaiting approval.
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {pending.map((event) => (
            <Card key={event.id} className="overflow-hidden p-0">
              <img
                src={event.banner || '/placeholder-event.png'}
                alt={event.title}
                className="h-36 w-full object-cover"
              />

              <div className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="primary">
                    {typeof event.category === 'object'
                      ? event.category?.name || 'Uncategorized'
                      : event.category || 'Uncategorized'}
                  </Badge>
                  <Badge variant="warning">Pending</Badge>
                </div>

                <h3 className="font-bold text-slate-800 dark:text-white mb-1 line-clamp-1">
                  {event.title}
                </h3>

                <p className="text-xs text-slate-400 mb-4">
                  by {event.organizer?.name || 'Unknown organizer'}
                  {' · '}
                  {event.venue || event.location || 'Venue not specified'}
                </p>

                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Check}
                    className="flex-1"
                    disabled={processingId !== null}
                    onClick={() => act(event.id, 'approved')}
                  >
                    {processingId === event.id ? 'Updating...' : 'Approve'}
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    icon={X}
                    className="flex-1"
                    disabled={processingId !== null}
                    onClick={() => act(event.id, 'rejected')}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
