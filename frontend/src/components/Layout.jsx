import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { CAN_REPORT, HAS_QUEUE, ROLE_LABELS, ROLES } from '../auth/roles.js'

const NAV = [
  { to: '/report', label: 'Report issue', roles: CAN_REPORT },
  { to: '/my-issues', label: 'My issues', roles: CAN_REPORT },
  { to: '/queue', label: 'My queue', roles: HAS_QUEUE },
  { to: '/oversight', label: 'Oversight', roles: [ROLES.PRINCIPAL] },
  { to: '/admin', label: 'Admin', roles: [ROLES.ADMIN] },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const links = NAV.filter((n) => n.roles.includes(user.role))

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="text-lg font-bold text-brand">CampusFix</span>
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
            <span className="text-slate-500">
              {user.loginId} · {ROLE_LABELS[user.role]}
            </span>
            <button onClick={logout} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
