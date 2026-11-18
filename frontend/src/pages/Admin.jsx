import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABELS } from '../auth/roles.js'
import { useDemo } from '../mock/store.jsx'
import { CATEGORIES, USERS } from '../mock/data.js'
import { STATUS_LABEL, duration } from '../mock/format.js'
import { Button, Empty, PageTitle, fieldClass } from '../components/ui.jsx'

const TABS = ['Moderation', 'Deadlines', 'Analytics', 'Users']

function Moderation() {
  const { user } = useAuth()
  const { issues, act } = useDemo()
  const flagged = issues.filter((i) => i.flag && !i.hidden)
  if (!flagged.length) return <Empty>No flagged reports. The AI flags, an admin decides.</Empty>
  return (
    <ul className="space-y-3">
      {flagged.map((i) => (
        <li key={i.code} className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-white p-4">
          <div className="flex-1">
            <Link to={`/issues/${i.code}`} className="font-semibold">{i.code} “{i.title}”</Link>
            <p className="text-sm text-red-700">AI flag: {i.flag}</p>
          </div>
          <Button variant="secondary" onClick={() => act('MODERATE', user, { code: i.code, decision: 'approve' })}>Approve</Button>
          <Button onClick={() => act('MODERATE', user, { code: i.code, decision: 'hide' })} className="bg-red-600">Hide</Button>
        </li>
      ))}
    </ul>
  )
}

function Deadlines() {
  const { deadlines, act } = useDemo()
  const [draft, setDraft] = useState(deadlines)
  return (
    <div className="max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-600">Hours each level gets before an issue escalates. Applies from the next level change.</p>
      {['URGENT', 'NORMAL', 'LOW'].map((p) => (
        <label key={p} className="flex items-center justify-between gap-4 text-sm font-medium">
          {p[0] + p.slice(1).toLowerCase()}
          <input type="number" min={1} value={draft[p]} onChange={(e) => setDraft({ ...draft, [p]: Number(e.target.value) })} className={`${fieldClass} w-28`} />
        </label>
      ))}
      <Button onClick={() => ['URGENT', 'NORMAL', 'LOW'].forEach((p) => act('DEADLINE', null, { priority: p, hours: draft[p] }))}>Save</Button>
    </div>
  )
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map(([, n]) => n))
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2">
        {rows.map(([label, n]) => (
          <li key={label} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-2 text-sm">
            <span className="truncate text-slate-600">{label}</span>
            <span className="h-3 rounded bg-brand" style={{ width: `${(100 * n) / max}%`, opacity: n ? 1 : 0.15 }} />
            <span className="text-right font-semibold">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Analytics() {
  const { issues } = useDemo()
  const resolved = issues.filter((i) => i.resolvedAt)
  const avg = resolved.length ? resolved.reduce((s, i) => s + (i.resolvedAt - i.createdAt), 0) / resolved.length : 0
  const count = (f) => issues.filter(f).length
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="grid grid-cols-3 gap-3 lg:col-span-2">
        {[[issues.length, 'issues reported'], [resolved.length ? duration(avg) : '—', 'average time to resolve'],
          [issues.reduce((s, i) => s + i.escalations, 0), 'escalations']].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-2xl font-bold">{v}</p>
            <p className="text-sm text-slate-500">{l}</p>
          </div>
        ))}
      </div>
      <Bars title="By category" rows={CATEGORIES.map((c) => [c, count((i) => i.category === c)])} />
      <Bars title="By status" rows={Object.entries(STATUS_LABEL).map(([s, l]) => [l, count((i) => i.status === s)])} />
    </div>
  )
}

function Users() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr><th className="p-3">Login ID</th><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Class / section / department</th></tr>
        </thead>
        <tbody>
          {USERS.map((u) => (
            <tr key={u.loginId} className="border-t border-slate-100">
              <td className="p-3 font-mono">{u.loginId}</td>
              <td className="p-3">{u.name}</td>
              <td className="p-3">{ROLE_LABELS[u.role]}</td>
              <td className="p-3 text-slate-500">{u.classroom || u.section || u.department || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const PANELS = { Moderation, Deadlines, Analytics, Users }

export default function Admin() {
  const [tab, setTab] = useState('Moderation')
  const Panel = PANELS[tab]
  return (
    <>
      <PageTitle title="Administration" sub="School structure, deadlines, moderation and analytics." />
      <div className="mb-5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${t === tab ? 'bg-brand-tint text-brand' : 'text-slate-600 hover:bg-slate-100'}`}>
            {t}
          </button>
        ))}
      </div>
      <Panel />
    </>
  )
}
