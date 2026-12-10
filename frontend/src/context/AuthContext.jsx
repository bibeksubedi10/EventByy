import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import api from '@/lib/api'

const AuthContext = createContext(null)


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the session: if a token is saved, ask the backend who it belongs to.
  useEffect(() => {
    const token = localStorage.getItem('eventby_token')
    if (!token) {
      setLoading(false)
      return
    }
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('eventby_token'))
      .finally(() => setLoading(false))
  }, [])

  const saveSession = (data) => {
    localStorage.setItem('eventby_token', data.token)
    setUser(data.user)
  }

  // Login form. Returns { success, user } or { success: false, message }.
  const authenticate = useCallback(async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password })
      saveSession(res.data)
      return { success: true, user: res.data.user }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Could not reach the server.' }
    }
  }, [])

  // Register form. Returns { success, user } or { success: false, message }.
  const register = useCallback(async (data) => {
    try {
      const res = await api.post('/auth/register', data)
      saveSession(res.data)
      return { success: true, user: res.data.user }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Could not reach the server.' }
    }
  }, [])

  const updateProfile = useCallback(async (profile) => {
    const res = await api.put('/users/me', profile)
    setUser(res.data.data)
    return res.data.data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('eventby_token')
    localStorage.removeItem('eventby_user')
    setUser(null)
  }, [])

  return (
   <AuthContext.Provider value={{ user, loading, authenticate, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
