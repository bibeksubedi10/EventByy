import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { User, Mail, Phone, Camera } from 'lucide-react'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const { register, handleSubmit } = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '', phone: user?.phone || '' } })
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const onSubmit = async (values) => {
    setSaving(true)
    try { await updateProfile({ name: values.name.trim(), phone: values.phone.trim() }); toast('Profile updated successfully!', 'success') }
    catch (error) { toast(error.response?.data?.message || 'Could not save profile changes.', 'error') }
    finally { setSaving(false) }
  }

  const onPhoto = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append('avatar', file)
      const res = await api.post('/users/me/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      await updateProfile({ avatar: res.data.data.avatar })
      toast('Profile photo updated!', 'success')
    } catch (error) {
      toast(error.response?.data?.message || 'Could not upload that photo (JPG/PNG/WEBP/GIF, max 2 MB).', 'error')
    } finally { setUploading(false) }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">My Profile</h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">Manage your personal information.</p>

      <Card className="p-6 mb-6 flex items-center gap-5">
        <div className="relative shrink-0">
          <img src={user?.avatar} alt="Profile" className="w-20 h-20 rounded-full object-cover ring-4 ring-primary-100 dark:ring-primary-500/20" />
          <button
            type="button"
            title="Change profile photo"
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-primary-500 text-white shadow hover:bg-primary-600"
          >
            <Camera size={14} />
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onPhoto} />
        </div>
        <div>
          <p className="font-bold text-lg text-slate-800 dark:text-white">{user?.name}</p>
          <p className="text-sm text-slate-400 capitalize">{user?.role} · Member since {user?.createdAt ? new Date(user.createdAt).getFullYear() : '—'}</p>
          <Button variant="outline" size="sm" className="mt-2" icon={Camera} loading={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? 'Uploading…' : 'Change photo'}
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Full name" icon={User} {...register('name')} />
          <Input label="Email address" icon={Mail} type="email" value={user?.email || ''} readOnly disabled />
          <Input label="Phone number" icon={Phone} {...register('phone')} />
          <Button type="submit" variant="primary" loading={saving}>Save changes</Button>
        </form>
      </Card>
    </div>
  )
}
