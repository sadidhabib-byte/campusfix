import { Link } from 'react-router-dom'
import { LEVEL_LABEL, PRIORITY_LABEL, STATUS_LABEL, timeLeft } from '../lib/format.js'
import { useT } from '../i18n/index.jsx'
import { message, name } from '../i18n/server.js'

const PRIORITY_STYLE = {
  URGENT: 'bg-red-50 text-red-700 ring-red-200',
  NORMAL: 'bg-slate-100 text-slate-700 ring-slate-200',
  LOW: 'bg-slate-50 text-slate-500 ring-slate-200',
}
const STATUS_STYLE = {
  SUBMITTED: 'bg-blue-50 text-blue-700',
  FORWARDED: 'bg-blue-50 text-blue-700',
  ASSIGNED: 'bg-indigo-50 text-indigo-700',
  IN_PROGRESS: 'bg-amber-50 text-amber-800',
  RESOLVED: 'bg-brand-tint text-brand',
  REJECTED: 'bg-slate-100 text-slate-500',
}

export const Badge = ({ className = '', children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>
)

export function PriorityBadge({ priority }) {
  const { t } = useT()
  return <Badge className={`ring-1 ${PRIORITY_STYLE[priority]}`}>{t(PRIORITY_LABEL[priority])}</Badge>
}

export function StatusBadge({ status }) {
  const { t } = useT()
  return <Badge className={STATUS_STYLE[status]}>{t(STATUS_LABEL[status])}</Badge>
}

export function LevelBadge({ level }) {
  const { t } = useT()
  return <Badge className="bg-white text-slate-600 ring-1 ring-slate-200">{t(LEVEL_LABEL[level])}</Badge>
}

export function TimeLeft({ issue }) {
  useT()
  const t = timeLeft(issue)
  if (!t) return null
  return (
    <span className={`text-xs font-semibold ${t.overdue ? 'text-red-600' : t.soon ? 'text-escalated' : 'text-slate-500'}`}>
      ⏱ {t.text}
    </span>
  )
}

export function PageTitle({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

export function IssueRow({ issue, children }) {
  const { t, num } = useT()
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-0 flex-1">
        <Link to={`/issues/${issue.code}`} className="font-semibold hover:text-brand">
          <span className="text-slate-400">{issue.code}</span> {issue.title}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>{name(issue.location)}</span>
          <PriorityBadge priority={issue.priority} />
          <StatusBadge status={issue.status} />
          <LevelBadge level={issue.level} />
          {issue.escalations > 0 && <Badge className="bg-amber-50 text-escalated">{t('Escalated ×{n}', { n: issue.escalations })}</Badge>}
          {issue.photos?.length > 0 && <Badge className="bg-slate-100 text-slate-600">📷 {num(issue.photos.length)}</Badge>}
          <TimeLeft issue={issue} />
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </li>
  )
}

export const Button = ({ variant = 'primary', className = '', ...props }) => (
  <button
    className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-40 ${
      variant === 'primary' ? 'bg-brand text-white hover:bg-brand-dark' : 'border border-slate-300 bg-white hover:bg-slate-100'
    } ${className}`}
    {...props}
  />
)

export function Loading() {
  const { t } = useT()
  return <p className="text-sm text-slate-500">{t('Loading…')}</p>
}

export function ErrorNote({ error }) {
  useT()
  return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">{message(error.message)}</p>
}

export const Empty = ({ children }) => (
  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{children}</p>
)

export const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none'
