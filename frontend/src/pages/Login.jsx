import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { HOME_BY_ROLE, ROLE_LABELS } from '../auth/roles.js'
import { DEMO_PASSWORD } from '../demoAccounts.js'
import { api, getServer, isNativeApp, useServerFlags } from '../api.js'
import { fieldClass } from '../components/ui.jsx'
import { LangSwitch, useT } from '../i18n/index.jsx'
import { message } from '../i18n/server.js'

export default function Login() {
  const { t } = useT()
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  // Quick-login list (SHOW_LOGINS=1 or DEMO_MODE=1 on the server): the accounts that exist right now
  const { showLogins } = useServerFlags()
  const [accounts, setAccounts] = useState([])
  useEffect(() => {
    if (showLogins) api('/auth/logins').then(setAccounts).catch(() => {})
  }, [showLogins])

  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const err = await login(loginId, password)
    setBusy(false)
    if (err) return setError(err)
    navigate('/')
  }

  const fill = (id) => {
    setLoginId(id)
    setPassword(DEMO_PASSWORD)
    setError(null)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-10 lg:flex-row lg:items-start lg:pt-24">
      <form onSubmit={submit} className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="school-stripe -mx-6 -mt-6 mb-5" />
        <div className="flex items-start justify-between gap-3">
          <img src={`${import.meta.env.BASE_URL}school-logo.png`} alt="Al-Sharif International School" className="h-16 w-auto" />
          <LangSwitch />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-brand">CampusFix</h1>
        <p className="mt-1 text-sm text-slate-500">{t('Al Sharif International School · Mirpur 10')}</p>

        <label className="mt-6 block text-sm font-medium" htmlFor="loginId">{t('Student or staff ID')}</label>
        <input id="loginId" value={loginId} onChange={(e) => setLoginId(e.target.value)} className={`mt-1 ${fieldClass}`} autoComplete="username" />

        <label className="mt-4 block text-sm font-medium" htmlFor="password">{t('Password')}</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={`mt-1 ${fieldClass}`} autoComplete="current-password" />

        {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{message(error)}</p>}

        <button disabled={busy} className="mt-6 w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {busy ? t('Signing in…') : t('Sign in')}
        </button>
        {isNativeApp() && (
          <p className="mt-4 text-center text-xs text-slate-500">
            {t('Server:')} {getServer()} · <Link to="/server" className="font-medium text-brand underline">{t('Change')}</Link>
          </p>
        )}
      </form>

      {showLogins && accounts.length > 0 && (
      <aside className="w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm">
        <h2 className="font-semibold text-amber-900">{t('Test accounts')}</h2>
        <p className="mt-1 text-amber-800">
          {t('Click one to fill the form. Test password:')} <code className="font-semibold">{DEMO_PASSWORD}</code>
        </p>
        <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto">
          {accounts.map(({ loginId: id, role }) => (
            <li key={id}>
              <button type="button" onClick={() => fill(id)} className="flex w-full justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-amber-100">
                <span className="font-mono">{id}</span>
                <span className="text-amber-800">{t(ROLE_LABELS[role])}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      )}
    </div>
  )
}
