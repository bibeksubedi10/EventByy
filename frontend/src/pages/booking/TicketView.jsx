import { useParams, Navigate, useNavigate } from 'react-router-dom'
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react'
import { Download, MapPin, Calendar, Clock, Ticket as TicketIcon, ArrowLeft } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useBooking } from '@/context/BookingContext'
import { useToast } from '@/context/ToastContext'

export default function TicketView() {
  const { id } = useParams()
  const { draft } = useBooking()
  const navigate = useNavigate()
  const { toast } = useToast()

  if (!draft || !draft.bookingId) return <Navigate to={`/events/${id}`} replace />

  const date = new Date(draft.event.date)

  // Saves the ticket's QR code as a PNG image (drawn on a hidden canvas below)
  const downloadTicket = (ticket) => {
    const canvas = document.getElementById(`qr-canvas-${ticket.ticketUid}`)
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `${ticket.ticketUid}.png`
    link.click()
    toast('Ticket QR code downloaded.', 'success')
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10">
      <button onClick={() => navigate('/app/bookings')} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-primary-600 mb-6">
        <ArrowLeft size={15} /> Back to bookings
      </button>

      {draft.tickets.map((ticket, i) => (
        <Card key={ticket.ticketUid} className="p-0 overflow-hidden mb-6" glass={false}>
          <div className="relative h-32 gradient-primary p-5 flex items-end">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,white,transparent_60%)]" />
            <div className="relative">
              <p className="text-white/70 text-xs">EventBy Digital Ticket</p>
              <h2 className="text-white font-display font-bold text-lg leading-tight">{draft.event.title}</h2>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -top-4 left-0 right-0 flex justify-between px-2">
              <div className="w-8 h-8 rounded-full bg-bg dark:bg-[#0B0A14]" />
              <div className="w-8 h-8 rounded-full bg-bg dark:bg-[#0B0A14]" />
            </div>
            <div className="border-t-2 border-dashed border-slate-200 dark:border-white/10 mx-8" />
          </div>

          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <div><p className="text-slate-400 text-xs mb-1 flex items-center gap-1"><Calendar size={12} /> Date</p><p className="font-semibold text-slate-800 dark:text-white">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p></div>
              <div><p className="text-slate-400 text-xs mb-1 flex items-center gap-1"><Clock size={12} /> Time</p><p className="font-semibold text-slate-800 dark:text-white">{draft.event.time}</p></div>
              <div className="col-span-2"><p className="text-slate-400 text-xs mb-1 flex items-center gap-1"><MapPin size={12} /> Venue</p><p className="font-semibold text-slate-800 dark:text-white">{draft.event.venue}</p></div>
            </div>

            <div className="flex flex-col items-center py-6 bg-slate-50 dark:bg-white/5 rounded-xl mb-4">
              <QRCodeSVG value={ticket.ticketUid} size={160} bgColor="transparent" fgColor="currentColor" className="text-slate-800 dark:text-white" />
              <p className="text-xs text-slate-400 mt-3 font-mono">{ticket.ticketUid}</p>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
              <span>Ticket {i + 1} of {draft.quantity}</span>
              {ticket.isUsed
                ? <span className="flex items-center gap-1 text-slate-400 font-semibold"><TicketIcon size={12} /> Used</span>
                : <span className="flex items-center gap-1 text-emerald-500 font-semibold"><TicketIcon size={12} /> Valid</span>}
            </div>

            <div className="hidden">
              <QRCodeCanvas id={`qr-canvas-${ticket.ticketUid}`} value={ticket.ticketUid} size={400} bgColor="#ffffff" fgColor="#1E1B2E" marginSize={2} />
            </div>
            <Button variant="outline" size="md" className="w-full" icon={Download} onClick={() => downloadTicket(ticket)}>
              Download Ticket
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}
