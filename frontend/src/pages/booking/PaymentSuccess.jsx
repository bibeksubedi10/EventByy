
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import api from '@/lib/api'

export default function PaymentSuccess() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const bookingId = searchParams.get('bookingId')
  const navigate = useNavigate()

  const [booking, setBooking] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    if (!bookingId) {
      setStatus('invalid')
      return
    }

    let active = true

    api.get(`/bookings/${encodeURIComponent(bookingId)}`)
      .then((res) => {
        if (!active) return

        const result = res.data.data

        if (result.status !== 'confirmed') {
          setStatus('pending')
          return
        }

        setBooking(result)
        setStatus('confirmed')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [bookingId])

  if (status === 'loading') {
    return (
      <div className="text-center py-24 text-sm text-slate-400">
        Verifying your booking...
      </div>
    )
  }

  if (status !== 'confirmed') {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-800 dark:text-white mb-3">
          {status === 'pending'
            ? 'Payment is not confirmed yet'
            : 'Unable to verify your booking'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          {status === 'pending'
            ? 'Your booking is still awaiting payment confirmation. Please check your booking history before trying again.'
            : 'We could not retrieve your booking. Please sign in and check your booking history.'}
        </p>
        <Button variant="primary" onClick={() => navigate('/app/bookings')}>
          Go to Booking History
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 12, stiffness: 200 }}
        className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center mx-auto mb-8"
      >
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.2, type: 'spring' }}
        >
          <CheckCircle2 size={48} className="text-emerald-500" />
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h1 className="font-display text-3xl font-extrabold text-slate-800 dark:text-white mb-3">
          Payment Successful!
        </h1>

        <p className="text-slate-500 dark:text-slate-400 mb-8">
          Your booking for{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            {booking.event?.title || 'your event'}
          </strong>{' '}
          is confirmed. Your QR ticket has been generated.
        </p>

        <Card className="p-5 text-left mb-8">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-500 dark:text-slate-400">Booking ID</span>
            <span className="font-semibold text-slate-800 dark:text-white">
              {booking.bookingId}
            </span>
          </div>

          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-500 dark:text-slate-400">Tickets</span>
            <span className="font-semibold text-slate-800 dark:text-white">
              {booking.quantity}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">Amount Paid</span>
            <span className="font-semibold text-slate-800 dark:text-white">
              NPR {Number(booking.totalAmount).toLocaleString()}
            </span>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            icon={ArrowRight}
            iconRight
            onClick={() => navigate(`/events/${id}/ticket`)}
          >
            View My QR Ticket
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={() => navigate('/app/bookings')}
          >
            Go to Booking History
          </Button>
        </div>
      </motion.div>
    </div>
  )
}


