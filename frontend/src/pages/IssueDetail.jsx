import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { inQueue, useDemo } from '../mock/store.jsx'
import { DEPARTMENTS, DEPARTMENT_OF } from '../mock/data.js'
import { EVENT_LABEL, isOpen } from '../mock/format.js'
import { Badge, Button, LevelBadge, PriorityBadge, StatusBadge, TimeLeft, fieldClass } from '../components/ui.jsx'

const DOT = { ESCALATED: 'bg-escalated', RESOLVED: 'bg-brand', REJECTED: 'bg-slate-400', CREATED: 'bg-ink' }

function RejectBox({ onReject }) {
  const [reason, setReason] = useState('')
  return (
    <div className="flex gap-2">
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejecting" className={fieldClass} />
      <Button variant="secondary" disabled={!reason.trim()} onClick={() => onReject(reason.trim())}>Reject</Button>
    </div>
  )
}

// What the current owner of the issue can do at its level (FR-06, FR-08).
function Actions({ issue, user, act }) {
  const [priority, setPriority] = useState(issue.priority)
  const [department, setDepartment] = useState(issue.department || DEPARTMENT_OF[issue.aiCategory || issue.category])
  const [proof, setProof] = useState(null)
  const [note, setNote] = useState('')
  const p = { code: issue.code }

  if (!inQueue(user, issue)) return null

  const pickProof = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setProof(reader.result)
    reader.readAsDataURL(file)
  }

  return (
    <section className="rounded-2xl border-2 border-brand bg-white p-5">
      <h2 className="font-semibold">Your action</h2>
      {issue.level === 'L1_CLASS_TEACHER' && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-slate-600">Check that the issue is genuine, confirm its priority and forward it to the Section Coordinator.</p>
          <div className="flex flex-wrap gap-2">
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={`${fieldClass} sm:w-48`}>
              <option value="URGENT">Urgent</option><option value="NORMAL">Normal</option><option value="LOW">Low</option>
            </select>
            <Button onClick={() => act('FORWARD', user, { ...p, priority })}>Verify &amp; forward</Button>
          </div>
          <RejectBox onReject={(reason) => act('REJECT', user, { ...p, reason })} />
        </div>
      )}
      {(issue.level === 'L2_COORDINATOR' || issue.level === 'PRINCIPAL') && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-slate-600">
            {issue.level === 'PRINCIPAL'
              ? `${issue.department} missed its deadline. Send it back with a fresh deadline, or move it to another department.`
              : 'Assign the department that will fix it. The AI suggestion is pre-selected.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <select value={department} onChange={(e) => setDepartment(e.target.value)} className={`${fieldClass} sm:w-56`}>
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
            <Button onClick={() => act(issue.level === 'PRINCIPAL' ? 'REASSIGN' : 'ASSIGN', user, { ...p, department })}>
              {issue.level === 'PRINCIPAL' ? 'Reassign' : 'Assign'}
            </Button>
          </div>
          {issue.level === 'L2_COORDINATOR' && <RejectBox onReject={(reason) => act('REJECT', user, { ...p, reason })} />}
        </div>
      )}
      {issue.level === 'L3_DEPARTMENT' && issue.status === 'ASSIGNED' && (
        <div className="mt-3">
          <Button onClick={() => act('START', user, p)}>Start work</Button>
        </div>
      )}
      {issue.level === 'L3_DEPARTMENT' && issue.status === 'IN_PROGRESS' && (
        <div className="mt-3 space-y-3">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done? (optional)" className={fieldClass} />
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50">
              {proof ? 'Proof photo added ✓' : '+ Proof photo (optional)'}
              <input type="file" accept="image/jpeg,image/png" onChange={pickProof} className="sr-only" />
            </label>
            <Button onClick={() => act('RESOLVE', user, { ...p, proof, note: note.trim() || undefined })}>Mark resolved</Button>
          </div>
        </div>
      )}
    </section>
  )
}

export default function IssueDetail() {
  const { code } = useParams()
  const { user } = useAuth()
  const { issues, now, act, nameOf } = useDemo()
  const issue = issues.find((i) => i.code === code)

  if (!issue) return <p className="text-slate-500">Issue {code} not found. <Link to="/" className="text-brand underline">Go home</Link></p>
  const voted = issue.upvoters.includes(user.loginId)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-slate-400">{issue.code}</p>
          <h1 className="text-2xl font-bold">{issue.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>{issue.location}</span>
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
            <LevelBadge level={issue.level} />
            {issue.department && <Badge className="bg-slate-100 text-slate-700">{issue.department}</Badge>}
            <TimeLeft issue={issue} now={now} />
          </div>
        </div>
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-700">{issue.description}</p>
        {issue.photos.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {issue.photos.map((src, i) => <img key={i} src={src} alt={`Photo ${i + 1}`} className="h-32 w-32 rounded-xl object-cover" />)}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <Button variant="secondary" onClick={() => act('UPVOTE', user, { code })} disabled={!isOpen(issue)}>
            ▲ {voted ? 'Supported' : 'Support'} · {issue.upvoters.length}
          </Button>
          <span>Reported by {nameOf(issue.reporter)} · category {issue.category}</span>
        </div>
        <Actions key={`${issue.level}-${issue.status}`} issue={issue} user={user} act={act} />
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Timeline</h2>
        <ol className="mt-4 space-y-4">
          {issue.events.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[e.type] || 'bg-blue-600'}`} />
              <div className="text-sm">
                <p className={`font-medium ${e.type === 'ESCALATED' ? 'text-escalated' : ''}`}>{EVENT_LABEL[e.type] || e.type}</p>
                {e.note && <p className="text-slate-600">{e.note}</p>}
                <p className="text-xs text-slate-400">
                  {e.actor} · {new Date(e.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}
