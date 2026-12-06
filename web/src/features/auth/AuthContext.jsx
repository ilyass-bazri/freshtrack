import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, tokenStore } from '../../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!tokenStore.get())

  useEffect(() => {
    if (tokenStore.get()) {
      api('/me')
        .then((res) => setUser(res.data))
        .catch(() => tokenStore.clear())
        .finally(() => setReady(true))
    }
    const expired = () => setUser(null)
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await api('/login', { method: 'POST', body: { email, password } })
    tokenStore.set(res.token)
    setUser(res.user)
  }, [])

  const logout = useCallback(async () => {
    await api('/logout', { method: 'POST' }).catch(() => {})
    tokenStore.clear()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, ready, isManager: user?.role === 'manager', login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
