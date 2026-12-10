import { useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Wallet, ShieldCheck, ArrowRight } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Breadcrumb from '@/components/common/Breadcrumb'
import { useBooking } from '@/context/BookingContext'
import { useToast } from '@/context/ToastContext'
import api from '@/lib/api'
 
const methods = [
  {
    id: 'esewa',
    label: 'eSewa',
    desc: 'Pay securely through the eSewa payment gateway',
    icon: Wallet,
    color: '#60BB46',
  },
]

export default function Checkout() {
  const { id } = useParams()
  const { draft, confirmBooking } = useBooking()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [method, setMethod] = useState('esewa')
  const [processing, setProcessing] = useState(false)

  if (!draft) return <Navigate to={`/events/${id}`} replace />

  // Creates the real booking on the server (seats are checked and deducted there), then shows the success page.
  
const handlePay = async () => {
  if (processing) return

  setProcessing(true)

  try {
    // FREE EVENT
    if (Number(draft.totalAmount) === 0) {
      const result = await confirmBooking('free')

      if (!result.success) {
        toast(result.message, 'error')
        setProcessing(false)
        return
      }

      if (!result.bookingId) {
        toast('Booking ID was not returned. Please check booking history.', 'error')
        setProcessing(false)
        return
      }

      navigate(
        `/events/${id}/payment-success?bookingId=${encodeURIComponent(result.bookingId)}`
      )
      return
    }

    // PAID EVENT: initiate eSewa payment
    const response = await api.post('/payments/esewa/initiate', {
      eventId: draft.event.id,
      quantity: draft.quantity,
    })

    const payment = response.data.data

    if (!payment?.paymentUrl || !payment?.paymentData) {
      throw new Error('The server returned incomplete eSewa payment details.')
    }

    // Submit payment form to eSewa
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = payment.paymentUrl

    Object.entries(payment.paymentData).forEach(([key, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = key
      input.value = String(value)
      form.appendChild(input)
    })

    document.body.appendChild(form)
    form.submit()
  } catch (error) {
    toast(
      error.response?.data?.message ||
        error.message ||
        'Unable to start payment. Please try again.',
      'error'
    )
    setProcessing(false)
  }
}


  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'Events', to: '/events' }, { label: draft.event.title, to: `/events/${draft.event.id}` }, { label: 'Checkout' }]} />

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4">Select Payment Method</h3>
            <div className="space-y-3">
              {methods.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMethod(m.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors text-left ${method === m.id ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-slate-200 dark:border-white/10'}`}
                >
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${m.color}1A`, color: m.color }}>
                    <m.icon size={20} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800 dark:text-white text-sm">{m.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{m.desc}</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${method === m.id ? 'border-primary-500' : 'border-slate-300 dark:border-white/20'}`}>
                    {method === m.id && <div className="w-2.5 h-2.5 rounded-full bg-primary-500" />}
                  </div>
                </button>
              ))}
            </div>

            {method === 'esewa' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-5 p-4 rounded-xl bg-[#60BB46]/10 border border-[#60BB46]/20">
                <p className="text-xs text-[#3f7d2e] dark:text-[#8fd677]">
                  You will be redirected to the eSewa UAT payment gateway to complete your payment. Your booking and QR tickets will be confirmed only after payment verification.
                </p>
              </motion.div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500" /> Secure checkout</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Your payment is encrypted and processed securely. Your unique QR ticket will be generated the instant payment is confirmed.</p>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="p-6 sticky top-28">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4">Order Summary</h3>
            <div className="flex gap-3 mb-4">
              <img src={draft.event.banner} className="w-16 h-16 rounded-lg object-cover shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white leading-tight">{draft.event.title}</p>
                <p className="text-xs text-slate-400 mt-1">{new Date(draft.event.date).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm border-t border-slate-100 dark:border-white/10 pt-4">
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Tickets × {draft.quantity}</span><span className="text-slate-700 dark:text-slate-200">{draft.totalAmount === 0 ? 'Free' : `NPR ${draft.totalAmount.toLocaleString()}`}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Service fee</span><span className="text-slate-700 dark:text-slate-200">NPR 0</span></div>
            </div>
            <div className="h-px bg-slate-100 dark:bg-white/10 my-4" />
            <div className="flex justify-between mb-6">
              <span className="font-bold text-slate-800 dark:text-white">Total</span>
              <span className="font-extrabold text-xl text-slate-800 dark:text-white">{draft.totalAmount === 0 ? 'Free' : `NPR ${draft.totalAmount.toLocaleString()}`}</span>
            </div>
            <Button variant="primary" size="lg" className="w-full" icon={ArrowRight} iconRight loading={processing} onClick={handlePay}>
              {draft.totalAmount === 0 ? 'Confirm Free Booking' : `Pay NPR ${draft.totalAmount.toLocaleString()}`}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  )
}
