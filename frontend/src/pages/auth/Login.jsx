import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import AuthLayout from './AuthLayout'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

export default function Login() {
  const { register, handleSubmit, formState: { errors }, setError } = useForm()
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
 const { authenticate } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const onSubmit = async (data) => {
    setLoading(true)
    const result = await authenticate(data.email, data.password)
    setLoading(false)
    if (!result.success) {
      setError('password', { message: result.message })
      toast(result.message, 'error')
      return
    }
    const { user } = result
    toast(`Welcome back, ${user.name}!`, 'success')
    navigate(user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/app')
  }

  

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to book tickets or manage your events.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Email address" type="email" icon={Mail} placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })} />

        <div className="relative">
          <Input label="Password" type={showPw ? 'text' : 'password'} icon={Lock} placeholder="••••••••"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required' })} />
          <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3.5 top-[38px] text-slate-400">
            {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <input type="checkbox" className="rounded accent-primary-500" /> Remember me
          </label>
          <Link to="/forgot-password" className="font-medium text-primary-600 dark:text-primary-300 hover:underline">Forgot password?</Link>
        </div>

       

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>Log in</Button>
      </form>

      

     



      <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-8">
        Don't have an account? <Link to="/register" className="font-semibold text-primary-600 dark:text-primary-300 hover:underline">Sign up</Link>
      </p>
    </AuthLayout>
  )
}
