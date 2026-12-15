// Oturum bilgisi (kullanici + token) uygulamanin her yerinden okunabilsin diye Context'te tutulur.
// Token tarayicida (localStorage) saklanir; sayfa yenilenince /auth/me ile kullanici geri yuklenir.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()))

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (!tokenStore.get()) return
    api('/auth/me')
      .then(setUser)
      .catch(logout)
      .finally(() => setLoading(false))
  }, [logout])

  const saveSession = ({ token, user: u }) => {
    tokenStore.set(token)
    setUser(u)
    return u
  }

  const login = useCallback(async (email, password) => saveSession(await api('/auth/login', { method: 'POST', body: { email, password } })), [])
  const register = useCallback(async (form) => saveSession(await api('/auth/register', { method: 'POST', body: form })), [])

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, loading, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı')
  return ctx
}
