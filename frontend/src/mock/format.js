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
  IN_PROGRESS: 'Work started',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
  ESCALATED: 'Escalated',
  PRIORITY: 'Priority changed',
  REASSIGNED: 'Reassigned by the Principal',
  MODERATED: 'Moderation decision',
}

export const isOpen = (i) => !['RESOLVED', 'REJECTED'].includes(i.status)

export function duration(ms) {
  const m = Math.round(Math.abs(ms) / 60000)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h} h ${m % 60 ? `${m % 60} min` : ''}`.trim()
  return `${Math.floor(h / 24)} days`
}

export function timeLeft(issue, now) {
  if (!isOpen(issue) || !issue.dueAt) return null
  const ms = issue.dueAt - now
  return { ms, overdue: ms <= 0, text: ms <= 0 ? `${duration(ms)} overdue` : `${duration(ms)} left` }
}

export function when(ts, now) {
  const ago = now - ts
  if (ago < 60000) return 'just now'
  return `${duration(ago)} ago`
}
