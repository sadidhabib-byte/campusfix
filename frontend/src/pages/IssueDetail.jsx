import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { api, useLoad } from '../api.js'
import { EVENT_LABEL, PRIORITY_LABEL, formatTime, isOpen, percent } from '../lib/format.js'
import { Badge, Button, ErrorNote, LevelBadge, Loading, PriorityBadge, StatusBadge, TimeLeft, fieldClass } from '../components/ui.jsx'
import PhotoPicker from '../components/PhotoPicker.jsx'
import { useT } from '../i18n/index.jsx'
import { message, name } from '../i18n/server.js'

const DOT = { ESCALATED: 'bg-escalated', RESOLVED: 'bg-brand', REJECTED: 'bg-slate-400', CREATED: 'bg-ink' }

// Thumbnails that open full size, so staff on a computer can see the problem clearly
function Photos({ title, photos }) {
  const { t } = useT()
  const [open, setOpen] = useState(null)
  if (!photos.length) return null
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-slate-600">{title}</h2>
      <div className="flex flex-wrap gap-3">
        {photos.map((src, i) => (
          <button key={i} type="button" onClick={() => setOpen(src)} aria-label={t('{title}: open photo {n}', { title, n: i + 1 })} className="rounded-xl ring-brand hover:ring-2">
            <img src={src} alt={`${title} ${i + 1}`} className="h-32 w-32 rounded-xl object-cover sm:h-40 sm:w-40" />
          </button>
        ))}
      </div>
      {open && (
        <div role="dialog" aria-label={t('Photo')} onClick={() => setOpen(null)} className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
          <img src={open} alt={t('Full size')} className="max-h-full max-w-full rounded-lg object-contain" />
          <button type="button" onClick={() => setOpen(null)} className="absolute right-4 top-4 rounded-full bg-white px-3 py-1 text-sm font-semibold">{t('Close')}</button>
        </div>
      )}
    </section>
  )
}

// The buttons the API says this user may use at the issue's current stage (FR-06, FR-08)
function Actions({ issue, departments, onDone }) {
  const { t } = useT()
  const [priority, setPriority] = useState(issue.priority)
  const [department, setDepartment] = useState(issue.suggestedDepartmentId ?? departments[0]?.id)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [proof, setProof] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const can = (a) => issue.actions.includes(a)
  if (!issue.actions.length) return null

  const run = async (action, body) => {
    setBusy(true)
    setError(null)
    try {
      await api(`/issues/${issue.code}/${action}`, { method: 'POST', body })
      onDone()
    } catch (err) {
      setError(err)
    }
    setBusy(false)
  }

  return (
    <section className="rounded-2xl border-2 border-brand bg-white p-5">
      <h2 className="font-semibold">{t('Your action')}</h2>
      <div className="mt-3 space-y-3">
        {can('forward') && (
          <>
            <p className="text-sm text-slate-600">{t('Check that the issue is genuine, confirm its priority and forward it to the Section Coordinator.')}</p>
            <div className="flex flex-wrap gap-2">
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className={`${fieldClass} sm:w-48`}>
                {Object.entries(PRIORITY_LABEL).map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
              </select>
              <Button disabled={busy} onClick={() => run('forward', { priority })}>{t('Verify & forward')}</Button>
            </div>
          </>
        )}
        {can('assign') && (
          <>
            <p className="text-sm text-slate-600">
              {issue.level === 'PRINCIPAL'
                ? t('{department} missed its deadline. Send it back with a fresh deadline, or move it to another department.', { department: issue.department ? name(issue.department) : t('The department') })
                : t('Assign the department that will fix it. The department for this category is pre-selected.')}
            </p>
            <div className="flex flex-wrap gap-2">
              <select value={department} onChange={(e) => setDepartment(Number(e.target.value))} className={`${fieldClass} sm:w-56`}>
                {departments.map((d) => <option key={d.id} value={d.id}>{name(d.name)}</option>)}
              </select>
              <Button disabled={busy} onClick={() => run('assign', { departmentId: department })}>
                {issue.level === 'PRINCIPAL' ? t('Reassign') : t('Assign')}
              </Button>
            </div>
          </>
        )}
        {can('reject') && (
          <div className="flex gap-2">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Reason for rejecting')} className={fieldClass} />
            <Button variant="secondary" disabled={busy || !reason.trim()} onClick={() => run('reject', { reason })}>{t('Reject')}</Button>
          </div>
        )}
        {can('start') && <Button disabled={busy} onClick={() => run('start')}>{t('Start work')}</Button>}
        {can('resolve') && (
          <>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('What was done? (optional)')} className={fieldClass} />
            <p className="text-sm text-slate-600">{t('Proof photo of the fix (optional): the reporter sees it.')}</p>
            {proof && (
              <div className="relative w-fit">
                <img src={proof} alt={t('Proof of the fix')} className="h-24 w-24 rounded-lg object-cover" />
                <button type="button" onClick={() => setProof(null)} aria-label={t('Remove proof photo')} className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-slate-800 text-sm text-white">×</button>
              </div>
            )}
            <PhotoPicker count={proof ? 1 : 0} max={1} proof onAdd={([p]) => setProof(p)} onError={setError} />
            <Button disabled={busy} onClick={() => run('resolve', { note: note.trim() || undefined, proof: proof || undefined })} className="w-full sm:w-auto">
              {t('Mark resolved')}
            </Button>
          </>
        )}
        {error && <ErrorNote error={error} />}
      </div>
    </section>
  )
}

// PB-14: students and teachers support an open issue that affects them too, instead of reporting it again
function SupportButton({ issue, onDone }) {
  const { t, num } = useT()
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const canSupport = ['STUDENT', 'TEACHER'].includes(user.role) && !issue.mine && isOpen(issue)
  const toggle = async () => {
    setBusy(true)
    try {
      await api(`/issues/${issue.code}/support`, { method: 'POST' })
      onDone()
    } finally {
      setBusy(false)
    }
  }
  if (!canSupport) return <Badge className="bg-slate-100 text-slate-700">▲ {t('{n} supporting', { n: issue.supporters })}</Badge>
  return (
    <Button variant="secondary" disabled={busy} onClick={toggle}>
      ▲ {issue.supportedByMe ? t('Supported') : t('Support')} · {num(issue.supporters)}
    </Button>
  )
}

// What the AI model suggested at report time, so staff can see when the reporter chose differently
function AiNote({ issue }) {
  const { t } = useT()
  const { category, priority, confidence } = issue.ai
  if (!category && !priority) return null // e.g. a Bangla report: the English-only model made no suggestion
  const differs = (category && category !== issue.category) || (priority && priority !== issue.priority)
  return (
    <p className="text-sm text-slate-500">
      {t('AI suggested {category}', { category: category ? name(category) : t('no category') })}
      {priority && <> · {t(PRIORITY_LABEL[priority])}</>}
      {confidence != null && <> ({t('{pct} sure', { pct: percent(confidence) })})</>}
      {differs && <span className="text-slate-400"> · {t('the reporter chose differently')}</span>}
    </p>
  )
}

export default function IssueDetail() {
  const { t } = useT()
  const { code } = useParams()
  const { user, version } = useAuth()
  const { data, error, loading, reload } = useLoad(`/issues/${code}`, [version])
  const meta = useLoad('/meta')

  if (loading || meta.loading) return <Loading />
  if (error) return <p className="text-slate-500">{message(error.message)} <Link to="/" className="text-brand underline">{t('Go home')}</Link></p>
  const issue = data

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-slate-400">{issue.code}</p>
          <h1 className="text-2xl font-bold">{issue.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>{name(issue.location)}</span>
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
            <LevelBadge level={issue.level} />
            {issue.department && <Badge className="bg-slate-100 text-slate-700">{name(issue.department)}</Badge>}
            <TimeLeft issue={issue} />
          </div>
        </div>
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-700">{issue.description}</p>
        <Photos title={t('Photos from the reporter')} photos={issue.photos} />
        <Photos title={t('Proof of fix')} photos={issue.proofPhotos ?? []} />
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <SupportButton issue={issue} onDone={reload} />
          <span>{t('Reported by {reporter} · category {category}', { reporter: name(issue.reporter), category: name(issue.category) })}</span>
        </div>
        {issue.ai && user.role !== 'STUDENT' && <AiNote issue={issue} />}
        {meta.data && (
          <Actions
            key={`${issue.level}-${issue.status}`}
            issue={issue}
            departments={meta.data.departments}
            onDone={reload}
          />
        )}
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t('Timeline')}</h2>
        <ol className="mt-4 space-y-4">
          {issue.events.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[e.type] || 'bg-blue-600'}`} />
              <div className="text-sm">
                <p className={`font-medium ${e.type === 'ESCALATED' ? 'text-escalated' : ''}`}>{EVENT_LABEL[e.type] ? t(EVENT_LABEL[e.type]) : e.type}</p>
                {e.note && <p className="text-slate-600">{message(e.note)}</p>}
                <p className="text-xs text-slate-400">{name(e.actor)} · {formatTime(e.at)}</p>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}
