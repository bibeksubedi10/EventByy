import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ScanLine, CheckCircle2, XCircle, Camera, ImagePlus } from 'lucide-react'
import jsQR from 'jsqr'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import api from '@/lib/api'

// Decode a QR from any image source (camera frame or uploaded photo) using
// jsQR, so scanning works in every browser — not just those with the native
// BarcodeDetector API (which Chrome/Edge on Windows does not provide).
function decodeQr(source, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(source, 0, 0, width, height)
  return jsQR(ctx.getImageData(0, 0, width, height).data, width, height)?.data || null
}

export default function TicketValidation() {
  const [manualCode, setManualCode] = useState('')
  const [result, setResult] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [message, setMessage] = useState('')
  const videoRef = useRef(null)
  const fileRef = useRef(null)
  const validateRef = useRef(null)

  const validate = async (code) => {
    if (!code.trim()) return
    setMessage('Validating ticket against the server…')
    try {
      const r = await api.post('/bookings/validate-ticket', { ticketUid: code.trim() })
      setResult({ status: r.data.status || 'valid', ticket: r.data.data || r.data.ticket })
      setMessage(r.data.message || 'Ticket validated.')
    } catch (e) {
      setResult({ status: e.response?.data?.status || 'invalid' })
      setMessage(e.response?.data?.message || 'Could not validate ticket. Check your server connection.')
    }
  }
  validateRef.current = validate

  useEffect(() => {
    if (!scanning) return undefined
    let stopped = false
    let stream
    let frameId
    let lastScan = 0
    const stopWithMessage = (text) => { if (!stopped) { setMessage(text); setScanning(false) } }

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          stopWithMessage('Camera access requires HTTPS or localhost and a supported browser. You can upload a QR photo instead.')
          return
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        if (stopped) { stream.getTracks().forEach((track) => track.stop()); return }
        if (!videoRef.current) return
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setMessage('Camera active. Point it at an EventBy ticket QR code.')

        const scanFrame = async (timestamp) => {
          if (stopped || !videoRef.current) return
          const video = videoRef.current
          if (timestamp - lastScan > 120 && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth) {
            lastScan = timestamp
            try {
              const code = decodeQr(video, video.videoWidth, video.videoHeight)
              if (code) {
                stopped = true
                setManualCode(code)
                setScanning(false)
                stream?.getTracks().forEach((track) => track.stop())
                setMessage(`Scanned ${code} — validating…`)
                await validateRef.current?.(code)
                return
              }
            } catch { /* keep scanning while the camera frame is not ready */ }
          }
          if (!stopped) frameId = requestAnimationFrame(scanFrame)
        }
        frameId = requestAnimationFrame(scanFrame)
      } catch (error) {
        stopWithMessage(error?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access, upload a QR photo, or enter the ticket ID manually.'
          : 'Could not start the camera. Upload a QR photo or enter the ticket ID manually.')
      }
    }
    start()
    return () => {
      stopped = true
      if (frameId) cancelAnimationFrame(frameId)
      stream?.getTracks().forEach((track) => track.stop())
      if (videoRef.current) videoRef.current.srcObject = null
    }
  }, [scanning])

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setResult(null)
    setMessage('Reading QR from photo…')
    try {
      const url = URL.createObjectURL(file)
      const image = new Image()
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url })
      const code = decodeQr(image, image.naturalWidth, image.naturalHeight)
      URL.revokeObjectURL(url)
      if (!code) {
        setMessage('No QR code found in that photo. Try a clearer image or enter the ticket ID manually.')
        return
      }
      setManualCode(code)
      setMessage(`Scanned ${code} — validating…`)
      await validate(code)
    } catch {
      setMessage('Could not read that image. Try another photo or enter the ticket ID manually.')
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">QR Ticket Validator</h1>
        <p className="text-slate-500 dark:text-slate-400">Scan attendee QR codes to validate entry at the venue.</p>
      </div>

      <Card className="p-8 mb-6">
        <div className="relative aspect-square max-w-xs mx-auto rounded-2xl bg-slate-900 dark:bg-black flex items-center justify-center overflow-hidden mb-6">
          <div className="absolute inset-6 border-2 border-primary-400/50 rounded-2xl" />
          {scanning && (
            <motion.div
              className="absolute left-6 right-6 h-0.5 bg-primary-400 shadow-[0_0_10px_2px_rgba(108,76,241,0.8)]"
              animate={{ top: ['10%', '90%', '10%'] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
            />
          )}
          {scanning ? <video ref={videoRef} muted playsInline className="absolute inset-0 w-full h-full object-cover" /> : <Camera size={40} className="text-white/20" />}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="primary" size="lg" className="flex-1" icon={ScanLine} onClick={() => scanning ? setScanning(false) : (setResult(null), setScanning(true))}>
            {scanning ? 'Stop Camera Scan' : 'Start Camera Scan'}
          </Button>
          <Button variant="outline" size="lg" className="flex-1" icon={ImagePlus} onClick={() => fileRef.current?.click()}>
            Upload QR Photo
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
      </Card>

      <Card className="p-6 mb-6">
        <h3 className="font-bold text-slate-800 dark:text-white mb-4 text-sm">Or enter ticket ID manually</h3>
        <div className="flex gap-2">
          <Input placeholder="e.g. TCK-1-EVB-10021-0" value={manualCode} onChange={(e) => setManualCode(e.target.value)} className="flex-1" />
          <Button variant="outline" onClick={() => validate(manualCode)}>Validate</Button>
        </div>
        <p className="text-xs text-slate-400 mt-2">Enter the unique ticket ID printed beneath the QR code.</p>
      </Card>

      {message && <p className="text-sm text-slate-500 mb-4">{message}</p>}
      {result && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`p-6 text-center ${result.status === 'valid' ? 'border border-emerald-200 dark:border-emerald-500/30' : 'border border-red-200 dark:border-red-500/30'}`}>
            {result.status === 'valid' && (
              <>
                <CheckCircle2 size={40} className="text-emerald-500 mx-auto mb-3" />
                <p className="font-bold text-emerald-600 dark:text-emerald-400 mb-1">Entry Approved</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{result.ticket?.user?.name || 'Ticket holder'} · {result.ticket?.event?.title || 'Event'}</p>
              </>
            )}
            {result.status === 'used' && (
              <>
                <XCircle size={40} className="text-amber-500 mx-auto mb-3" />
                <p className="font-bold text-amber-600 dark:text-amber-400 mb-1">Ticket Already Used</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">This QR code was already validated at entry.</p>
              </>
            )}
            {result.status === 'invalid' && (
              <>
                <XCircle size={40} className="text-red-500 mx-auto mb-3" />
                <p className="font-bold text-red-600 dark:text-red-400 mb-1">Invalid Ticket</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">This ticket code was not found in our system.</p>
              </>
            )}
          </Card>
        </motion.div>
      )}
    </div>
  )
}
