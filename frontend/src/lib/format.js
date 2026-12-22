export const LEVEL_LABEL = {
  L1_CLASS_TEACHER: 'L1 · Class Teacher',
  L2_COORDINATOR: 'L2 · Coordinator',
  L3_DEPARTMENT: 'L3 · Department',
  PRINCIPAL: 'Principal',
}

export const STATUS_LABEL = {
  SUBMITTED: 'Submitted',
  FORWARDED: 'Forwarded',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
}

export const EVENT_LABEL = {
  CREATED: 'Reported',
  FORWARDED: 'Forwarded to the Section Coordinator',
  ASSIGNED: 'Assigned to a department',
  STATUS_CHANGED: 'Work started',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
  ESCALATED: 'Escalated',
  REMINDER_SENT: 'Deadline reminder sent',
  PRIORITY_CHANGED: 'Priority changed',
}

export const isOpen = (i) => !['RESOLVED', 'REJECTED'].includes(i.status)

const ms = (t) => (typeof t === 'number' ? t : Date.parse(t))

export function duration(span) {
  const m = Math.round(Math.abs(span) / 60000)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h} h ${m % 60 ? `${m % 60} min` : ''}`.trim()
  return `${Math.floor(h / 24)} days`
}

export function timeLeft(issue, now = Date.now()) {
  if (!isOpen(issue) || !issue.dueAt) return null
  const left = ms(issue.dueAt) - now
  const total = ms(issue.dueAt) - ms(issue.levelEnteredAt)
  return { ms: left, soon: left > 0 && left < 0.25 * total, overdue: left <= 0, text: left <= 0 ? `${duration(left)} overdue` : `${duration(left)} left` }
}

export const formatTime = (t) =>
  new Date(ms(t)).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
