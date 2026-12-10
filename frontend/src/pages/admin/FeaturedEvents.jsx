
import { useEffect, useState } from 'react'
import { Star, StarOff, RefreshCw } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

export default function FeaturedEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const { toast } = useToast()

  const loadEvents = async () => {
    setLoading(true)
    try {
      const response = await api.get('/events', {
        params: { sort: 'upcoming', limit: 50 },
      })
      setEvents(response.data.data || [])
    } catch (error) {
      console.error('Failed to load events:', error)
      toast('Could not load events. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [])

  const toggleFeatured = async (event) => {
    const nextFeatured = !event.featured

    try {
      setProcessingId(event.id)
      await api.patch(`/admin/events/${event.id}/featured`, {
        featured: nextFeatured,
      })

      setEvents((current) =>
        current.map((item) =>
          item.id === event.id
            ? { ...item, featured: nextFeatured }
            : item
        )
      )

      toast(
        nextFeatured
          ? 'Event added to Featured Events.'
          : 'Event removed from Featured Events.',
        'success'
      )
    } catch (error) {
      console.error('Failed to update featured event:', error)
      toast(
        error.response?.data?.message || 'Could not update this event.',
        'error'
      )
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">
            Featured Events
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choose which upcoming events appear in the homepage featured section.
          </p>
        </div>

        <Button onClick={loadEvents} disabled={loading}>
          <RefreshCw size={16} className="mr-2" />
          Refresh
        </Button>
      </div>

      {loading ? (
        <Card className="p-6">
          <p className="text-sm text-slate-500">Loading upcoming events...</p>
        </Card>
      ) : events.length === 0 ? (
        <Card className="p-6">
          <p className="text-sm text-slate-500">
            No upcoming events found.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {events.map((event) => (
            <Card key={event.id} className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <img
                  src={event.banner || '/placeholder-event.png'}
                  alt={event.title}
                  className="w-full sm:w-28 h-36 sm:h-24 rounded-lg object-cover"
                />

                <div className="flex-1 min-w-0">
                  <h2 className="font-bold text-slate-800 dark:text-white">
                    {event.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {event.venue || 'Venue not specified'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant={event.featured ? 'success' : 'default'}>
                      {event.featured ? 'Featured' : 'Not featured'}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {event.date
                        ? new Date(event.date).toLocaleDateString()
                        : 'Date not set'}
                    </span>
                  </div>
                </div>

                <Button
                  onClick={() => toggleFeatured(event)}
                  disabled={processingId === event.id}
                  variant={event.featured ? 'secondary' : 'primary'}
                >
                  {event.featured ? (
                    <>
                      <StarOff size={16} className="mr-2" />
                      Unfeature
                    </>
                  ) : (
                    <>
                      <Star size={16} className="mr-2" />
                      Feature event
                    </>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
