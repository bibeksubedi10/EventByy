import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  console.log('ProtectedRoute check:', {
  path: window.location.pathname,
  role: user?.role,
  loading,
  allowedRoles: roles,
})

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/app'
    return <Navigate to={fallback} replace />
  }
  return <Outlet />
}
