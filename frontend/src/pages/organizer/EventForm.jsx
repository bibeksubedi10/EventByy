import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useParams, useNavigate } from 'react-router-dom'
import { UploadCloud, Save, ArrowLeft } from 'lucide-react'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

export default function EventForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const [existing, setExisting] = useState(null)
  const [categories, setCategories] = useState([])
  const [loadError, setLoadError] = useState('')
  const navigate = useNavigate()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [banner, setBanner] = useState(existing?.banner || null)
  const [bannerFile, setBannerFile] = useState(null)

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { price: 0, seatLimit: 100 } })
  useEffect(() => {
    api.get('/categories').then(r => { setCategories(r.data.data || []); if (!isEdit && r.data.data?.length) reset({ category: r.data.data[0].name, price: 0, seatLimit: 100 }) }).catch(e => setLoadError(e.response?.data?.message || 'Could not load categories.'))
    if (isEdit) api.get(`/events/${id}`).then(r => { const e = r.data.data; setExisting(e); reset({ title:e.title, category:e.category, venue:e.venue, date:String(e.date).slice(0,10), time:e.time, price:e.price, seatLimit:e.seatLimit, description:e.description }) ; setBanner(e.banner || null) }).catch(e => setLoadError(e.response?.data?.message || 'Could not load event.'))
  }, [id, isEdit, reset])

  const onSubmit = async (values) => {
    setSaving(true)
    try { let savedBanner = banner; if (bannerFile) { const form = new FormData(); form.append('banner', bannerFile); const uploaded = await api.post('/events/upload-banner', form, { headers: { 'Content-Type': 'multipart/form-data' } }); savedBanner = uploaded.data.data.url } const payload = { title: values.title, categoryName: values.category, venue: values.venue, date: values.date, time: values.time || '18:00', price: Number(values.price || 0), seatLimit: Number(values.seatLimit), description: values.description || '', ...(typeof savedBanner === 'string' && !savedBanner.startsWith('blob:') ? { banner: savedBanner } : {}) }; if (isEdit) await api.put(`/events/${id}`, payload); else await api.post('/events', payload); toast(isEdit ? 'Event updated successfully!' : 'Event submitted for approval!', 'success'); navigate('/organizer/events') }
    catch (e) { toast(e.response?.data?.message || 'Could not save event. Check server connection and required fields.', 'error') } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-primary-600 mb-4">
        <ArrowLeft size={15} /> Back
      </button>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">{isEdit ? 'Edit Event' : 'Create New Event'}</h1>
      <p className="text-slate-500 dark:text-slate-400 mb-6">Fill in the details below to {isEdit ? 'update your' : 'publish a new'} event.</p>

      {loadError && <p className="mb-4 text-sm text-red-500">{loadError}</p>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="p-6">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Banner Image</h3>
          <label className="relative block h-48 rounded-xl border-2 border-dashed border-slate-200 dark:border-white/10 overflow-hidden cursor-pointer group">
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (!f.type.startsWith('image/')) { toast('Choose an image file.', 'error'); return } if (f.size > 5 * 1024 * 1024) { toast('Banner must be 5 MB or smaller.', 'error'); return } setBannerFile(f); setBanner(URL.createObjectURL(f)) } }} />
            {banner ? (
              <img src={banner} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <UploadCloud size={28} />
                <span className="text-sm">Click to upload banner image</span>
              </div>
            )}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
              <span className="text-white text-xs font-semibold">Change image</span>
            </div>
          </label>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-slate-800 dark:text-white mb-2">Event Details</h3>
          <Input label="Event title" placeholder="e.g. Kathmandu Music Fest 2026" error={errors.title?.message} {...register('title', { required: 'Title is required' })} />

          <label className="block">
            <span className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Category</span>
            <select {...register('category')} className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 px-4 py-2.5 text-sm outline-none text-slate-800 dark:text-slate-100">
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </label>

          <Input label="Venue" placeholder="e.g. Tudikhel Open Ground, Kathmandu" error={errors.venue?.message} {...register('venue', { required: 'Venue is required' })} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Event date" type="date" error={errors.date?.message} {...register('date', { required: true })} />
            <Input label="Event time" type="time" {...register('time')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Ticket price (NPR)" type="number" min={0} {...register('price', { valueAsNumber: true })} />
            <Input label="Seat limit" type="number" min={1} {...register('seatLimit', { valueAsNumber: true, required: true })} />
          </div>

          <label className="block">
            <span className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Description</span>
            <textarea rows={5} placeholder="Describe your event..." {...register('description')} className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 px-4 py-2.5 text-sm outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 resize-none" />
          </label>
        </Card>

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" variant="primary" icon={Save} loading={saving}>{isEdit ? 'Save Changes' : 'Publish Event'}</Button>
        </div>
      </form>
    </div>
  )
}
