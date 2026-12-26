import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABELS } from '../auth/roles.js'
import { api, useLoad } from '../api.js'
import { Badge, Button, Empty, ErrorNote, Loading, PageTitle, fieldClass } from '../components/ui.jsx'
import { PRIORITY_LABEL, formatTime, percent } from '../lib/format.js'
import { useT } from '../i18n/index.jsx'
import { name, reasons } from '../i18n/server.js'

const TABS = ['Users', 'Add user', 'Deadlines', 'Moderation']

function Users({ data, reload }) {
  const { t } = useT()
  const { user: me } = useAuth()
  const [resetFor, setResetFor] = useState(null)
  const [password, setPassword] = useState('')
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)

  const run = async (fn, done) => {
    setError(null)
    try {
      await fn()
      setNote(done)
      reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="space-y-3">
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {error && <ErrorNote error={error} />}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr><th className="p-3">{t('Login ID')}</th><th className="p-3">{t('Name')}</th><th className="p-3">{t('Role')}</th><th className="p-3">{t('Class / section / dept')}</th><th className="p-3">{t('Actions')}</th></tr>
          </thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id} className={`border-t border-slate-100 ${u.isActive ? '' : 'text-slate-400'}`}>
                <td className="p-3 font-mono">{u.loginId}</td>
                <td className="p-3">{name(u.name)} {!u.isActive && <Badge className="bg-slate-100 text-slate-500">{t('Deactivated')}</Badge>}</td>
                <td className="p-3">{t(ROLE_LABELS[u.role])}</td>
                <td className="p-3 text-slate-500">{u.place ? name(u.place) : '—'}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {u.id !== me.id && (
                      <Button variant="secondary" onClick={() => run(
                        () => api(`/admin/users/${u.id}`, { method: 'PATCH', body: { isActive: !u.isActive } }),
                        t(u.isActive ? '{id} can no longer log in.' : '{id} can log in again.', { id: u.loginId }),
                      )}>
                        {u.isActive ? t('Deactivate') : t('Reactivate')}
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => { setResetFor(resetFor === u.id ? null : u.id); setPassword('') }}>{t('Reset password')}</Button>
                  </div>
                  {resetFor === u.id && (
                    <div className="mt-2 flex gap-2">
                      <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('New password (6+ characters)')} className={fieldClass} />
                      <Button disabled={password.length < 6} onClick={() => run(
                        () => api(`/admin/users/${u.id}/password`, { method: 'POST', body: { password } }),
                        t('New password set for {id}.', { id: u.loginId }),
                      ).then(() => setResetFor(null))}>{t('Save')}</Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AddUser({ data, reload }) {
  const { t } = useT()
  const empty = { loginId: '', name: '', role: 'STUDENT', password: '', classroomId: '', sectionId: '', departmentId: '' }
  const [form, setForm] = useState(empty)
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      const u = await api('/admin/users', { method: 'POST', body: form })
      setNote(t('Created {id} ({role}).', { id: u.loginId, role: `${t(ROLE_LABELS[u.role])}${u.place ? `, ${name(u.place)}` : ''}` }))
      setForm(empty)
      reload()
    } catch (err) {
      setError(err)
    }
  }

  // "Class 5" rather than a bare "5", so it also reads well in Bangla (শ্রেণি ৫)
  const classes = data.classrooms.map((c) => ({ ...c, name: `Class ${c.name}` }))
  const select = (key, label, options, required) => (
    <label className="block text-sm font-medium">
      {label}{required && ' *'}
      <select value={form[key]} onChange={set(key)} className={`mt-1 ${fieldClass}`}>
        <option value="">{required ? t('Choose…') : t('None')}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{name(o.name)}</option>)}
      </select>
    </label>
  )

  return (
    <form onSubmit={submit} className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">{t('Login ID')} *<input value={form.loginId} onChange={set('loginId')} className={`mt-1 ${fieldClass}`} placeholder={t('e.g. {example}', { example: 's-7-b-3' })} /></label>
        <label className="block text-sm font-medium">{t('Name')} *<input value={form.name} onChange={set('name')} className={`mt-1 ${fieldClass}`} /></label>
        <label className="block text-sm font-medium">
          {t('Role')} *
          <select value={form.role} onChange={set('role')} className={`mt-1 ${fieldClass}`}>
            {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">{t('Password')} *<input type="text" value={form.password} onChange={set('password')} className={`mt-1 ${fieldClass}`} placeholder={t('6+ characters')} /></label>
        {form.role === 'STUDENT' && select('classroomId', t('Class'), classes, true)}
        {form.role === 'TEACHER' && select('classroomId', t('Class teacher of'), classes)}
        {form.role === 'COORDINATOR' && select('sectionId', t('Coordinator of'), data.sections)}
        {form.role === 'DEPT_STAFF' && select('departmentId', t('Department'), data.departments, true)}
      </div>
      {['TEACHER', 'COORDINATOR'].includes(form.role) && (
        <p className="text-xs text-slate-500">{t('Choosing a class or section makes this person its new L1 or L2 owner.')}</p>
      )}
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {error && <ErrorNote error={error} />}
      <Button>{t('Create user')}</Button>
    </form>
  )
}

function Deadlines({ data, reload }) {
  const { t } = useT()
  const [hours, setHours] = useState(data.deadlines)
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)

  const save = async () => {
    setError(null)
    try {
      await api('/admin/deadlines', { method: 'PUT', body: hours })
      setNote(t('Saved. New deadlines apply from the next time an issue reaches a level.'))
      reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-600">{t('Hours each level gets before an issue escalates to the next one.')}</p>
      {['URGENT', 'NORMAL', 'LOW'].map((p) => (
        <label key={p} className="flex items-center justify-between gap-4 text-sm font-medium">
          {t(PRIORITY_LABEL[p])}
          <input type="number" min={0.25} max={168} step={0.25} value={hours[p]} onChange={(e) => setHours({ ...hours, [p]: e.target.value })} className={`${fieldClass} w-28`} />
        </label>
      ))}
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {error && <ErrorNote error={error} />}
      <Button onClick={save}>{t('Save deadlines')}</Button>
    </div>
  )
}

// PB-15: reports the AI check flagged. The AI only flags; the admin keeps or hides each one.
function Moderation() {
  const { t } = useT()
  const { data, error, loading, reload } = useLoad('/admin/moderation')
  const [note, setNote] = useState(null)
  const [actionError, setActionError] = useState(null)

  const decide = async (flag, decision) => {
    setActionError(null)
    try {
      await api(`/admin/moderation/${flag.id}`, { method: 'POST', body: { decision } })
      setNote(t(decision === 'HIDDEN' ? '{code} is hidden and closed.' : '{code} stays visible.', { code: flag.issue.code }))
      reload()
    } catch (err) {
      setActionError(err)
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorNote error={error} />
  return (
    <div className="space-y-6">
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {actionError && <ErrorNote error={actionError} />}
      <section>
        <h2 className="mb-3 font-semibold">{t('Waiting for review ({n})', { n: data.pending.length })}</h2>
        {data.pending.length === 0 && <Empty>{t('No flagged reports. The AI check flags spam and abuse here.')}</Empty>}
        <ul className="space-y-3">
          {data.pending.map((f) => (
            <li key={f.id} className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="font-semibold"><span className="text-slate-400">{f.issue.code}</span> {f.issue.title}</p>
              <p className="mt-1 text-sm text-slate-700">{f.issue.description}</p>
              <p className="mt-2 text-xs text-amber-900">
                {reasons(f.reason)}{f.score != null && ` · ${t('score {pct}', { pct: percent(f.score) })}`} · {t('reported by {name}', { name: name(f.issue.reporter) })} · {formatTime(f.createdAt)}
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => decide(f, 'APPROVED')}>{t('Keep it')}</Button>
                <Button onClick={() => decide(f, 'HIDDEN')}>{t('Hide report')}</Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {data.reviewed.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">{t('Recently reviewed')}</h2>
          <ul className="space-y-2 text-sm">
            {data.reviewed.map((f) => (
              <li key={f.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <span className="text-slate-400">{f.issue.code}</span> {f.issue.title}{' '}
                <Badge className={f.decision === 'HIDDEN' ? 'bg-slate-100 text-slate-600' : 'bg-brand-tint text-brand'}>
                  {f.decision === 'HIDDEN' ? t('Hidden') : t('Kept')}
                </Badge>
                <span className="block text-xs text-slate-500">{reasons(f.reason)} · {name(f.reviewer)} · {formatTime(f.reviewedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const PANELS = { Users, 'Add user': AddUser, Deadlines, Moderation }

// PB-12: admin basics, PB-15: moderation
export default function Admin() {
  const { t } = useT()
  const [tab, setTab] = useState('Users')
  const { data, error, loading, reload } = useLoad('/admin/structure')
  const Panel = PANELS[tab]

  return (
    <>
      <PageTitle title={t('Administration')} sub={t('Accounts, deadline rules and flagged reports for the school.')} />
      <div className="mb-5 flex flex-wrap gap-1">
        {TABS.map((tabName) => (
          <button key={tabName} onClick={() => setTab(tabName)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tabName === tab ? 'bg-brand-tint text-brand' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t(tabName)}
          </button>
        ))}
      </div>
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data && <Panel key={tab} data={data} reload={reload} />}
    </>
  )
}
