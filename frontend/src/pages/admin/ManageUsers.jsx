
import { useEffect, useState } from 'react'
import { Search, ShieldOff, ShieldCheck, Check, X } from 'lucide-react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import api from '@/lib/api'

export default function ManageUsers() {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    api.get('/admin/users')
      .then((response) => {
        setUsers(response.data.data || [])
      })
      .catch((err) => {
        console.error('Failed to load users:', err)
        setError('Could not load users. Please log in as an admin and refresh.')
      })
      .finally(() => setLoading(false))
  }, [])
  const toggleStatus = async (user) => {
  const currentStatus = String(user.status).toLowerCase()
  const nextStatus = currentStatus === 'active' ? 'suspended' : 'active'

  try {
    setProcessingId(user.id)

    const response = await api.patch(`/admin/users/${user.id}/status`, {
      status: nextStatus,
    })

    const updatedUser = response.data.data

    setUsers((currentUsers) =>
      currentUsers.map((item) =>
        item.id === user.id
          ? { ...item, status: updatedUser.status }
          : item
      )
    )
  } catch (err) {
    console.error('Failed to update user status:', err)
    window.alert(
      err.response?.data?.message || 'Could not update user status.'
    )
  } finally {
    setProcessingId(null)
  }
}

const reviewOrganizer = async (user, decision) => {
  const action = decision === 'approved' ? 'approve' : 'reject'

  if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
    return
  }

  try {
    setProcessingId(user.id)

    const response = await api.patch(
      `/admin/organizers/${user.id}/review`,
      { decision }
    )

    const updatedUser = response.data.data

    setUsers((currentUsers) =>
      currentUsers.map((item) =>
        item.id === user.id
          ? { ...item, status: updatedUser.status }
          : item
      )
    )

    window.alert(response.data.message)
  } catch (err) {
    window.alert(
      err.response?.data?.message || 'Could not review organizer.'
    )
  } finally {
    setProcessingId(null)
  }
}

  const filtered = users.filter((user) => {
    const matchesSearch =
      `${user.name || ''} ${user.email || ''}`
        .toLowerCase()
        .includes(query.toLowerCase())

    const matchesRole =
      roleFilter === 'all' || user.role === roleFilter

    return matchesSearch && matchesRole
  })

  return (
    <div>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mb-1">
        Manage Users
      </h1>

      <p className="text-slate-500 dark:text-slate-400 mb-6">
        {users.length} registered users on the platform.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border-none text-sm outline-none text-slate-700 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>

        <div className="flex gap-2">
          {['all', 'attendee', 'organizer', 'admin'].map((role) => (
            <button
              key={role}
              onClick={() => setRoleFilter(role)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize ${
                roleFilter === role
                  ? 'bg-primary-500 text-white'
                  : 'glass text-slate-600 dark:text-slate-300'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading users...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : filtered.length === 0 ? (
        <Card className="p-6 text-center text-slate-500">
          No users found.
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="text-left text-xs text-slate-400 uppercase border-b border-slate-100 dark:border-white/10">
                <th className="p-4 font-semibold">User</th>
                <th className="p-4 font-semibold">Role</th>
                <th className="p-4 font-semibold">Joined</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.slice(0, 25).map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-slate-50 dark:border-white/5 last:border-0"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt=""
                          className="w-9 h-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                          {user.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                      )}

                      <div>
                        <p className="font-medium text-slate-800 dark:text-white">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <Badge variant="neutral" className="capitalize">
                      {user.role}
                    </Badge>
                  </td>

                  <td className="p-4 text-slate-500 dark:text-slate-400">
                    {user.joined
                      ? new Date(user.joined).toLocaleDateString()
                      : '—'}
                  </td>

                  <td className="p-4">
                    <Badge
                      variant={
                        String(user.status).toLowerCase() === 'active'
                          ? 'success'
                          : 'danger'
                      }
                      className="capitalize"
                    >
                      {user.status || 'unknown'}
                    </Badge>
                  </td>

                 

<td className="p-4 text-right">
  {user.role === 'organizer' && user.status === 'pending' ? (
    <div className="flex justify-end gap-2">
      <button
        onClick={() => reviewOrganizer(user, 'approved')}
        disabled={processingId !== null}
        className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold disabled:opacity-50"
      >
        <Check size={12} className="inline mr-1" />
        Approve
      </button>

      <button
        onClick={() => reviewOrganizer(user, 'rejected')}
        disabled={processingId !== null}
        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50"
      >
        <X size={12} className="inline mr-1" />
        Reject
      </button>
    </div>
  ) : (
    <button
      onClick={() => toggleStatus(user)}
      disabled={processingId !== null || user.role === 'admin'}
      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg glass text-slate-600 dark:text-slate-300 disabled:opacity-50"
    >
      {processingId === user.id
        ? 'Updating...'
        : user.status === 'active'
          ? <><ShieldOff size={12} /> Suspend</>
          : <><ShieldCheck size={12} /> Reactivate</>}
    </button>
  )}
</td>


                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
