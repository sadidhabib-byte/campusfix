import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { HOME_BY_ROLE, ROLE_LABELS } from '../auth/roles.js'

// Sprint 1: pick a role to preview each dashboard. Sprint 2 adds password login against the API.
export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [loginId, setLoginId] = useState('')
  const [role, setRole] = useState('STUDENT')

  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />

  const submit = (e) => {
    e.preventDefault()
    login(loginId.trim() || 'demo', role)
    navigate(HOME_BY_ROLE[role])
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-brand">CampusFix</h1>
        <p className="mt-1 text-sm text-slate-500">Al Sharif International School</p>

        <label className="mt-6 block text-sm font-medium" htmlFor="loginId">Student or staff ID</label>
        <input
          id="loginId"
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand focus:outline-none"
          placeholder="e.g. s-7-b-1"
        />

        <label className="mt-4 block text-sm font-medium" htmlFor="role">Preview as (development only)</label>
        <select
          id="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        >
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <button className="mt-6 w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:opacity-90">Continue</button>
      </form>
    </div>
  )
}
