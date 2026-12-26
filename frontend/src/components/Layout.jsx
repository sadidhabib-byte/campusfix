import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { CAN_REPORT, HAS_QUEUE, ROLE_LABELS, ROLES } from '../auth/roles.js'
import { api, useDemoMode } from '../api.js'
import { ago } from '../lib/format.js'
import { LangSwitch, useT } from '../i18n/index.jsx'
import { message, name } from '../i18n/server.js'

const NAV = [
  { to: '/report', label: 'Report issue', roles: CAN_REPORT },
  { to: '/my-issues', label: 'My issues', roles: CAN_REPORT },
  { to: '/queue', label: 'My queue', roles: HAS_QUEUE },
  { to: '/oversight', label: 'Oversight', roles: [ROLES.PRINCIPAL] },
  { to: '/admin', label: 'Admin', roles: [ROLES.ADMIN] },
]

// PB-10: bell with unread count; checks every 15 s and whenever the demo clock moves
const POLL_MS = 15000

function Bell() {
  const { t, num } = useT()
  const { version, refresh } = useAuth()
  const [data, setData] = useState({ unread: 0, items: [] })
  const [open, setOpen] = useState(false)
  const lastUnread = useRef(null)

  // A new notification means something changed (e.g. a report sent from a phone): reload the page's data too
  const load = useCallback(() => {
    api('/notifications')
      .then((d) => {
        if (lastUnread.current !== null && d.unread > lastUnread.current) refresh()
        lastUnread.current = d.unread
        setData(d)
      })
      .catch(() => {})
  }, [refresh])
  useEffect(() => {
    load()
    const t = setInterval(load, POLL_MS)
    return () => clearInterval(t)
  }, [load, version])

  const toggle = () => {
    if (!open && data.unread) api('/notifications/read', { method: 'POST' }).then(load).catch(() => {})
    setOpen(!open)
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-label={t('Notifications, {n} unread', { n: data.unread })} className="relative rounded-md p-1.5 hover:bg-slate-100">
        <span aria-hidden>🔔</span>
        {data.unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-bold text-white">{num(data.unread)}</span>
        )}
      </button>
      {open && (
        <>
        {/* On a phone the list covers the bell, so tapping anywhere outside it (or Close) closes it */}
        <button aria-label={t('Close notifications')} onClick={() => setOpen(false)} className="fixed inset-0 z-10 cursor-default" />
        <div className="fixed inset-x-3 top-16 z-20 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between px-2 pb-1">
            <span className="text-sm font-semibold">{t('Notifications')}</span>
            <button onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100">{t('Close')}</button>
          </div>
          {data.items.length === 0 && <p className="p-3 text-sm text-slate-500">{t('No notifications yet.')}</p>}
          {data.items.map((n) => (
            <Link
              key={n.id}
              to={n.code ? `/issues/${n.code}` : '#'}
              onClick={() => setOpen(false)}
              className={`block rounded-lg p-2 text-sm hover:bg-slate-50 ${n.read ? 'text-slate-500' : 'font-medium'}`}
            >
              {message(n.message)}
              <span className="block text-xs font-normal text-slate-400">{ago(n.at)}</span>
            </Link>
          ))}
        </div>
        </>
      )}
    </div>
  )
}

// Pilot demo controls: only work when the API runs with DEMO_MODE=1
function DemoBar() {
  const { t } = useT()
  const { refresh } = useAuth()
  const [note, setNote] = useState(null)

  const run = async (path, body, done) => {
    try {
      const res = await api(path, { method: 'POST', body })
      setNote(done(res))
      refresh()
    } catch (err) {
      setNote(err.status === 404 ? t('Demo controls are off on this server.') : message(err.message))
    }
  }
  const advance = (hours) =>
    run('/demo/advance', { hours }, (r) => t('+{hours} h · {escalated} issue(s) escalated · {reminders} reminder(s) sent', { hours: r.hours, escalated: r.escalated, reminders: r.reminders ?? 0 }))

  return (
    <div className="border-b border-amber-200 bg-amber-50 text-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="font-semibold text-amber-900">{t('Pilot demo · real data in PostgreSQL')}</span>
        {note && <span className="text-amber-800">{note}</span>}
        <div className="ml-auto flex gap-2">
          <button onClick={() => advance(1)} className="rounded-md bg-white px-2 py-1 font-medium ring-1 ring-amber-300 hover:bg-amber-100">
            {t('+{n} h', { n: 1 })}
          </button>
          <button onClick={() => advance(24)} className="rounded-md bg-white px-2 py-1 font-medium ring-1 ring-amber-300 hover:bg-amber-100">
            {t('+{n} h', { n: 24 })}
          </button>
          <button onClick={() => run('/demo/reset', {}, () => t('Sample issues restored'))} className="rounded-md px-2 py-1 text-amber-900 underline">
            {t('Reset demo')}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { t } = useT()
  const { user, logout } = useAuth()
  const links = NAV.filter((n) => n.roles.includes(user.role))
  const demoMode = useDemoMode()

  return (
    <div className="min-h-screen">
      <div className="school-stripe" />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-brand">
            <img src={`${import.meta.env.BASE_URL}school-seal.png`} alt="" className="h-9 w-9" />
            CampusFix
          </Link>
          <nav className="flex flex-wrap gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-brand-tint text-brand' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                {t(l.label)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <LangSwitch />
            <Bell />
            <span className="hidden text-slate-500 sm:inline">
              {name(user.name)}
              {user.name !== ROLE_LABELS[user.role] && ` · ${t(ROLE_LABELS[user.role])}`}
            </span>
            <button onClick={logout} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
              {t('Log out')}
            </button>
          </div>
        </div>
      </header>
      {demoMode && <DemoBar />}
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
