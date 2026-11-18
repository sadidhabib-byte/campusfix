import { createContext, useContext, useState } from 'react'
import { DEMO_PASSWORD, USERS } from '../mock/data.js'

// Clickable draft: checks the demo accounts in the browser. Sprint 2 replaces this with the JWT login API.
const AuthContext = createContext(null)
const STORAGE_KEY = 'campusfix.demoUser'

function loadUser() {
  try {
    return USERS.find((u) => u.loginId === localStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser)

  // Returns an error message, or null on success. One generic message, as in the acceptance criteria.
  const login = (loginId, password) => {
    const found = USERS.find((u) => u.loginId === loginId.trim().toLowerCase())
    if (!found || password !== DEMO_PASSWORD) return 'Wrong ID or password.'
    try {
      localStorage.setItem(STORAGE_KEY, found.loginId)
    } catch {
      // private window: stay logged in for this tab only
    }
    setUser(found)
    return null
  }

  const logout = () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
