import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { User, Mail, Lock, Ticket, Briefcase, Check } from 'lucide-react'
import AuthLayout from './AuthLayout'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

const roles = [
  { id: 'attendee', label: 'Attendee', desc: 'Discover & book event tickets', icon: Ticket },
  { id: 'organizer', label: 'Organizer', desc: 'Create & manage your own events', icon: Briefcase },
]

export default function Register() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [role, setRole] = useState('attendee')
  const [loading, setLoading] = useState(false)
  const { register: registerUser } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const onSubmit = async (data) => {
    setLoading(true)
    const result = await registerUser({ name: data.name, email: data.email, password: data.password, role })
    setLoading(false)
    if (!result.success) {
      toast(result.message, 'error')
      return
    }
    toast('Account created successfully.', 'success')
    const user = result.user
    navigate(user.role === 'organizer' ? '/organizer' : '/app')
  }

  return (
    <AuthLayout title="Create your account" subtitle="Join EventBy in less than a minute.">
      <div className="grid grid-cols-2 gap-3 mb-6">
        {roles.map((r) => (
          <motion.button
            key={r.id}
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setRole(r.id)}
            className={`relative text-left p-4 rounded-xl border-2 transition-colors ${role === r.id ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-slate-200 dark:border-white/10 glass'}`}
          >
            {role === r.id && <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center"><Check size={12} className="text-white" /></div>}
            <r.icon size={20} className="text-primary-500 mb-2" />
            <p className="text-sm font-bold text-slate-800 dark:text-white">{r.label}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{r.desc}</p>
          </motion.button>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Full name" icon={User} placeholder="Bibek Subedi" error={errors.name?.message}
          {...register('name', { required: 'Name is required' })} />
        <Input label="Email address" type="email" icon={Mail} placeholder="you@example.com" error={errors.email?.message}
          {...register('email', { required: 'Email is required' })} />
        <Input label="Password" type="password" icon={Lock} placeholder="Create a strong password" error={errors.password?.message}
          {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' } })} />

        <label className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
          <input type="checkbox" required className="mt-0.5 rounded accent-primary-500" />
          I agree to the <span className="text-primary-600 dark:text-primary-300 font-medium">Terms of Service</span> and <span className="text-primary-600 dark:text-primary-300 font-medium">Privacy Policy</span>
        </label>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
          Create {role === 'organizer' ? 'organizer' : 'attendee'} account
        </Button>
      </form>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-8">
        Already have an account? <Link to="/login" className="font-semibold text-primary-600 dark:text-primary-300 hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  )
}
