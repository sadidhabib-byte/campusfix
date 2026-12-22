import { useState } from 'react'
import { api, getServer, normalizeServer, setServer } from '../api.js'
import { fieldClass } from '../components/ui.jsx'
import { LangSwitch, useT } from '../i18n/index.jsx'

// Android app only: the laptop running CampusFix changes address between networks, so the app asks for it once
export default function ServerSetup() {
  const { t } = useT()
  const [input, setInput] = useState(getServer()?.replace(/^http:\/\//, '') ?? '')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const connect = async (e) => {
    e.preventDefault()
    setError(null)
    let url
    try {
      url = normalizeServer(input)
    } catch {
      return setError(t('That does not look like an address. Example: {example}', { example: '192.168.68.111:4000' }))
    }
    setBusy(true)
    try {
      await api('/health', { server: url })
      setServer(url)
      window.location.replace('/')
    } catch {
      setError(t('No CampusFix server answered at {url}. Is the laptop on the same Wi-Fi, and is the server running?', { url }))
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form onSubmit={connect} className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="school-stripe -mx-6 -mt-6 mb-5" />
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-brand">CampusFix</h1>
          <LangSwitch />
        </div>
        <p className="mt-1 text-sm text-slate-500">{t('Connect to the CampusFix server')}</p>
        <label className="mt-6 block text-sm font-medium" htmlFor="server">{t('Server address')}</label>
        <input
          id="server"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          className={`mt-1 ${fieldClass}`}
          placeholder="192.168.68.111:4000"
        />
        <p className="mt-2 text-xs text-slate-500">
          {t('The laptop prints this address when the server starts (“on this Wi-Fi: …”). Phone and laptop must be on the same Wi-Fi.')}
        </p>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{error}</p>}
        <button disabled={busy || !input.trim()} className="mt-6 w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {busy ? t('Connecting…') : t('Connect')}
        </button>
      </form>
    </div>
  )
}
