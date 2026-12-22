import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABELS } from '../auth/roles.js'
import { api, useLoad } from '../api.js'
import { Badge, Button, Empty, ErrorNote, Loading, PageTitle, fieldClass } from '../components/ui.jsx'
import { formatTime } from '../lib/format.js'

const TABS = ['Users', 'Add user', 'Deadlines', 'Moderation']

function Users({ data, reload }) {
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
            <tr><th className="p-3">Login ID</th><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Class / section / dept</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id} className={`border-t border-slate-100 ${u.isActive ? '' : 'text-slate-400'}`}>
                <td className="p-3 font-mono">{u.loginId}</td>
                <td className="p-3">{u.name} {!u.isActive && <Badge className="bg-slate-100 text-slate-500">Deactivated</Badge>}</td>
                <td className="p-3">{ROLE_LABELS[u.role]}</td>
                <td className="p-3 text-slate-500">{u.place ?? '—'}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {u.id !== me.id && (
                      <Button variant="secondary" onClick={() => run(
                        () => api(`/admin/users/${u.id}`, { method: 'PATCH', body: { isActive: !u.isActive } }),
                        `${u.loginId} ${u.isActive ? 'can no longer log in' : 'can log in again'}.`,
                      )}>
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => { setResetFor(resetFor === u.id ? null : u.id); setPassword('') }}>Reset password</Button>
                  </div>
                  {resetFor === u.id && (
                    <div className="mt-2 flex gap-2">
                      <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (6+ characters)" className={fieldClass} />
                      <Button disabled={password.length < 6} onClick={() => run(
                        () => api(`/admin/users/${u.id}/password`, { method: 'POST', body: { password } }),
                        `New password set for ${u.loginId}.`,
                      ).then(() => setResetFor(null))}>Save</Button>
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
      setNote(`Created ${u.loginId} (${ROLE_LABELS[u.role]}${u.place ? `, ${u.place}` : ''}).`)
      setForm(empty)
      reload()
    } catch (err) {
      setError(err)
    }
  }

  const select = (key, label, options, required) => (
    <label className="block text-sm font-medium">
      {label}{required && ' *'}
      <select value={form[key]} onChange={set(key)} className={`mt-1 ${fieldClass}`}>
        <option value="">{required ? 'Choose…' : 'None'}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  )

  return (
    <form onSubmit={submit} className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Login ID *<input value={form.loginId} onChange={set('loginId')} className={`mt-1 ${fieldClass}`} placeholder="e.g. s-7-b-3" /></label>
        <label className="block text-sm font-medium">Name *<input value={form.name} onChange={set('name')} className={`mt-1 ${fieldClass}`} /></label>
        <label className="block text-sm font-medium">
          Role *
          <select value={form.role} onChange={set('role')} className={`mt-1 ${fieldClass}`}>
            {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Password *<input type="text" value={form.password} onChange={set('password')} className={`mt-1 ${fieldClass}`} placeholder="6+ characters" /></label>
        {form.role === 'STUDENT' && select('classroomId', 'Class', data.classrooms, true)}
        {form.role === 'TEACHER' && select('classroomId', 'Class teacher of', data.classrooms)}
        {form.role === 'COORDINATOR' && select('sectionId', 'Coordinator of', data.sections)}
        {form.role === 'DEPT_STAFF' && select('departmentId', 'Department', data.departments, true)}
      </div>
      {['TEACHER', 'COORDINATOR'].includes(form.role) && (
        <p className="text-xs text-slate-500">Choosing a class or section makes this person its new L1 or L2 owner.</p>
      )}
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {error && <ErrorNote error={error} />}
      <Button>Create user</Button>
    </form>
  )
}

function Deadlines({ data, reload }) {
  const [hours, setHours] = useState(data.deadlines)
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)

  const save = async () => {
    setError(null)
    try {
      await api('/admin/deadlines', { method: 'PUT', body: hours })
      setNote('Saved. New deadlines apply from the next time an issue reaches a level.')
      reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-600">Hours each level gets before an issue escalates to the next one.</p>
      {['URGENT', 'NORMAL', 'LOW'].map((p) => (
        <label key={p} className="flex items-center justify-between gap-4 text-sm font-medium">
          {p[0] + p.slice(1).toLowerCase()}
          <input type="number" min={0.25} max={168} step={0.25} value={hours[p]} onChange={(e) => setHours({ ...hours, [p]: e.target.value })} className={`${fieldClass} w-28`} />
        </label>
      ))}
      {note && <p className="rounded-lg bg-brand-tint p-3 text-sm font-medium text-brand">{note}</p>}
      {error && <ErrorNote error={error} />}
      <Button onClick={save}>Save deadlines</Button>
    </div>
  )
}

// PB-15: reports the AI check flagged. The AI only flags; the admin keeps or hides each one.
function Moderation() {
  const { data, error, loading, reload } = useLoad('/admin/moderation')
  const [note, setNote] = useState(null)
  const [actionError, setActionError] = useState(null)

  const decide = async (flag, decision) => {
    setActionError(null)
    try {
      await api(`/admin/moderation/${flag.id}`, { method: 'POST', body: { decision } })
      setNote(decision === 'HIDDEN' ? `${flag.issue.code} is hidden and closed.` : `${flag.issue.code} stays visible.`)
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
        <h2 className="mb-3 font-semibold">Waiting for review ({data.pending.length})</h2>
        {data.pending.length === 0 && <Empty>No flagged reports. The AI check flags spam and abuse here.</Empty>}
        <ul className="space-y-3">
          {data.pending.map((f) => (
            <li key={f.id} className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="font-semibold"><span className="text-slate-400">{f.issue.code}</span> {f.issue.title}</p>
              <p className="mt-1 text-sm text-slate-700">{f.issue.description}</p>
              <p className="mt-2 text-xs text-amber-900">
                {f.reason}{f.score != null && ` · score ${Math.round(f.score * 100)}%`} · reported by {f.issue.reporter} · {formatTime(f.createdAt)}
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => decide(f, 'APPROVED')}>Keep it</Button>
                <Button onClick={() => decide(f, 'HIDDEN')}>Hide report</Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {data.reviewed.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Recently reviewed</h2>
          <ul className="space-y-2 text-sm">
            {data.reviewed.map((f) => (
              <li key={f.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <span className="text-slate-400">{f.issue.code}</span> {f.issue.title}{' '}
                <Badge className={f.decision === 'HIDDEN' ? 'bg-slate-100 text-slate-600' : 'bg-brand-tint text-brand'}>
                  {f.decision === 'HIDDEN' ? 'Hidden' : 'Kept'}
                </Badge>
                <span className="block text-xs text-slate-500">{f.reason} · {f.reviewer} · {formatTime(f.reviewedAt)}</span>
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
  const [tab, setTab] = useState('Users')
  const { data, error, loading, reload } = useLoad('/admin/structure')
  const Panel = PANELS[tab]

  return (
    <>
      <PageTitle title="Administration" sub="Accounts, deadline rules and flagged reports for the school." />
      <div className="mb-5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${t === tab ? 'bg-brand-tint text-brand' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t}
          </button>
        ))}
      </div>
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data && <Panel key={tab} data={data} reload={reload} />}
    </>
  )
}
