import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import AuthLayout from './AuthLayout'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useToast } from '@/context/ToastContext'
import api from '@/lib/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const navigate = useNavigate()

  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try { await api.post('/auth/forgot-password', { email }); setSent(true); toast('Check the message from the server for next steps.', 'success') }
    catch (err) { setError(err.response?.data?.message || 'Password recovery is not configured on this server yet.') }
    finally { setLoading(false) }
  }

  if (sent) {
    return (
      <AuthLayout title="Check your inbox">
        <div className="text-center py-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={28} className="text-emerald-500" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">The server accepted your request for <strong className="text-slate-700 dark:text-slate-200">{email}</strong>.</p>
          <Button onClick={() => navigate('/login')} variant="primary" size="lg" className="w-full">Back to login</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we'll send you a reset code.">
      <form onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <Input label="Email address" type="email" icon={Mail} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>Send reset code</Button>
      </form>
      <Link to="/login" className="flex items-center justify-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-primary-600 mt-8">
        <ArrowLeft size={15} /> Back to log in
      </Link>
    </AuthLayout>
  )
}
