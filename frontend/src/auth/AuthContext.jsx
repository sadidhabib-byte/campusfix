import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(getToken()))
  // Bumped by the demo clock and reset so every page reloads its data
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false))
  }, [])

  // Returns an error message, or null on success
  const login = async (loginId, password) => {
    try {
      const { token, user: me } = await api('/auth/login', { method: 'POST', body: { loginId, password } })
      setToken(token)
      setUser(me)
      return null
    } catch (err) {
      return err.message
    }
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  if (checking) return null
  return <AuthContext.Provider value={{ user, login, logout, version, refresh }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
