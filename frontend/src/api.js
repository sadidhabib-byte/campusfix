import { useCallback, useEffect, useState } from 'react'

// Thin client for the Express API. The JWT lives in localStorage. In the browser the API is on the same origin
// (Vite proxies /api in development); the Android app has no server of its own, so it stores the laptop's address.
const TOKEN_KEY = 'campusfix.token'
const SERVER_KEY = 'campusfix.server'

const read = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    // private window: the value lasts for this tab only
  }
}

export const getToken = () => read(TOKEN_KEY)
export const setToken = (token) => write(TOKEN_KEY, token)

// True inside the Capacitor Android app
export const isNativeApp = () => Boolean(window.Capacitor?.isNativePlatform?.())
export const getServer = () => read(SERVER_KEY)
export const setServer = (url) => write(SERVER_KEY, url)
export const needsServer = () => isNativeApp() && !getServer()

// "192.168.1.5", "192.168.1.5:4000" or "http://192.168.1.5:4000/" → "http://192.168.1.5:4000" (throws if invalid)
export function normalizeServer(input) {
  const raw = input.trim()
  if (!raw || /\s/.test(raw)) throw new Error('Not an address')
  const url = new URL(/^https?:\/\//i.test(raw) ? raw : `http://${raw}`)
  if (!url.port) url.port = '4000'
  return url.origin
}

const base = () => (isNativeApp() ? getServer() ?? '' : '')

export async function api(path, { method = 'GET', body, server } = {}) {
  const token = getToken()
  let res
  try {
    res = await fetch(`${server ?? base()}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    const err = new Error('Cannot reach the CampusFix server. Check the Wi-Fi and the server address.')
    err.status = 0
    throw err
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

// Loads data for a page and reloads whenever `deps` change (e.g. after the demo clock moves)
export function useLoad(path, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const load = useCallback(() => {
    if (!path) return
    api(path)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => setState({ data: null, error, loading: false }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps])
  useEffect(load, [load])
  return { ...state, reload: load }
}

// `value`, once it has stopped changing for `ms` (so typing doesn't call the AI on every key)
export function useDebounced(value, ms = 500) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return settled
}

// The server's switches from /health: demoMode (DEMO_MODE=1) and showLogins (SHOW_LOGINS=1)
export function useServerFlags() {
  const [flags, setFlags] = useState({ demoMode: false, showLogins: false })
  useEffect(() => {
    api('/health')
      .then((d) => setFlags({ demoMode: Boolean(d.demoMode), showLogins: Boolean(d.showLogins) }))
      .catch(() => {})
  }, [])
  return flags
}

export const useDemoMode = () => useServerFlags().demoMode
