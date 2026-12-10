import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import AuthLayout from './AuthLayout'
import Button from '@/components/ui/Button'

export default function VerifyOtp() {
  return (
    <AuthLayout title="Email verification unavailable" subtitle="This server has not been configured to send or verify email codes.">
      <div className="py-5 text-center">
        <Mail size={38} className="mx-auto mb-4 text-amber-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Your account registration is saved in the database. Email OTP verification will become available after an email provider and secure verification-token flow are configured.</p>
        <Link to="/login"><Button variant="primary" size="lg" className="w-full">Continue to login</Button></Link>
      </div>
    </AuthLayout>
  )
}
