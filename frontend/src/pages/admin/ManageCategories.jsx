import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import api from '@/lib/api'
import { useToast } from '@/context/ToastContext'

export default function ManageCategories() {
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { api.get('/categories').then(r => setCategories(r.data.data || [])).catch(e => setError(e.response?.data?.message || 'Could not load categories from server.')) }, [])
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const { toast } = useToast()

  const addCategory = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    api.post('/categories', { name: name.trim() }).then(r => { setCategories(c => [...c, { ...r.data.data, count: 0 }]); toast('Category created!', 'success'); setName(''); setModalOpen(false) }).catch(e => toast(e.response?.data?.message || 'Could not create category. Admin login required.', 'error'))
  }

  const remove = (id) => { api.delete(`/categories/${id}`).then(() => { setCategories(c => c.filter(x => x.id !== id)); toast('Category removed.', 'success') }).catch(e => toast(e.response?.data?.message || 'Could not remove category. It may still have events.', 'error')) }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white">Manage Categories</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Organize events into browsable categories.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setModalOpen(true)}>Add Category</Button>
      </div>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <Card key={c.id} className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl" style={{ backgroundColor: `${c.color}1A` }} />
              <div><p className="font-semibold text-slate-800 dark:text-white text-sm">{c.name}</p><p className="text-xs text-slate-400">{c.count} events</p></div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" icon={Pencil} />
              <Button variant="ghost" size="sm" icon={Trash2} className="!text-red-500" onClick={() => remove(c.id)} />
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Category">
        <form onSubmit={addCategory} className="space-y-4">
          <Input label="Category name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Health & Wellness" />
          <Button type="submit" variant="primary" className="w-full">Create Category</Button>
        </form>
      </Modal>
    </div>
  )
}
