
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'

export default function PaymentFailed() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const bookingId = searchParams.get('bookingId')
  const isPending = searchParams.get('status') === 'pending'

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center">
      <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center mx-auto mb-6">
        <AlertCircle size={42} className="text-amber-500" />
      </div>

      <h1 className="font-display text-2xl font-extrabold text-slate-800 dark:text-white mb-3">
        {isPending ? 'Payment Not Confirmed Yet' : 'Payment Unsuccessful'}
      </h1>

      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        {isPending
          ? 'Your payment has not been confirmed yet. Please check your booking history before attempting another payment.'
          : 'We could not complete your payment. Please check your booking history for the latest status.'}
      </p>

      {bookingId && (
        <Card className="p-4 mb-6 text-left">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Booking ID
          </p>
          <p className="font-semibold text-slate-800 dark:text-white">
            {bookingId}
          </p>
        </Card>
      )}

      <Button
        variant="primary"
        className="w-full"
        onClick={() => navigate('/app/bookings')}
      >
        Go to Booking History
      </Button>
    </div>
  )
}
