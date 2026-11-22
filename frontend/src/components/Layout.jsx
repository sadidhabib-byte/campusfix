import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { CAN_REPORT, HAS_QUEUE, ROLE_LABELS, ROLES } from '../auth/roles.js'
import { useDemo } from '../mock/store.jsx'
import { duration, when } from '../mock/format.js'

const NAV = [
  { to: '/report', label: 'Report issue', roles: CAN_REPORT },
  { to: '/my-issues', label: 'My issues', roles: CAN_REPORT },
  { to: '/queue', label: 'My queue', roles: HAS_QUEUE },
  { to: '/oversight', label: 'Oversight', roles: [ROLES.PRINCIPAL] },
  { to: '/admin', label: 'Admin', roles: [ROLES.ADMIN] },
]

function Bell({ user }) {
  const { notifications, now, act } = useDemo()
  const [open, setOpen] = useState(false)
  const mine = notifications.filter((n) => n.to === user.loginId)
  const unread = mine.filter((n) => !n.read).length

  const toggle = () => {
    if (open && unread) act('READ', user)
    setOpen(!open)
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-label={`Notifications, ${unread} unread`} className="relative rounded-md p-1.5 hover:bg-slate-100">
        <span aria-hidden>🔔</span>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-bold text-white">{unread}</span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-20 rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
          {mine.length === 0 && <p className="p-3 text-sm text-slate-500">No notifications yet.</p>}
          {mine.slice(0, 8).map((n) => (
            <Link key={n.id} to={`/issues/${n.code}`} onClick={toggle} className={`block rounded-lg p-2 text-sm hover:bg-slate-50 ${n.read ? 'text-slate-500' : 'font-medium'}`}>
              {n.text}
              <span className="block text-xs font-normal text-slate-400">{when(n.at, now)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function DemoBanner() {
  const { offset, act } = useDemo()
  return (
    <div className="border-b border-amber-200 bg-amber-50 text-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="font-semibold text-amber-900">Draft demo · sample data, kept only in this browser</span>
        <span className="text-amber-800">Demo clock: {offset ? `+${duration(offset)}` : 'real time'}</span>
        <div className="ml-auto flex gap-2">
          <button onClick={() => act('ADVANCE', null, { hours: 1 })} className="rounded-md bg-white px-2 py-1 font-medium ring-1 ring-amber-300 hover:bg-amber-100">
            +1 h
          </button>
          <button onClick={() => act('ADVANCE', null, { hours: 24 })} className="rounded-md bg-white px-2 py-1 font-medium ring-1 ring-amber-300 hover:bg-amber-100">
            +24 h
          </button>
          <button onClick={() => act('RESET')} className="rounded-md px-2 py-1 text-amber-900 underline">
            Reset demo
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const links = NAV.filter((n) => n.roles.includes(user.role))

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-brand">CampusFix</Link>
          <nav className="flex flex-wrap gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-brand-tint text-brand' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Bell user={user} />
            <span className="hidden text-slate-500 sm:inline">
              {user.name}
              {user.name !== ROLE_LABELS[user.role] && ` · ${ROLE_LABELS[user.role]}`}
            </span>
            <button onClick={logout} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
              Log out
            </button>
          </div>
        </div>
      </header>
      <DemoBanner />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
