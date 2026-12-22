// Labels here are English keys: show them with t() so they follow the chosen language (i18n/bn.js)
import { dateLocale, num, t } from '../i18n/lang.js'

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

export const PRIORITY_LABEL = { URGENT: 'Urgent', NORMAL: 'Normal', LOW: 'Low' }

export function duration(span) {
  const m = Math.round(Math.abs(span) / 60000)
  if (m < 60) return t('{n} min', { n: m })
  const h = Math.floor(m / 60)
  if (h < 48) return (m % 60 ? t('{h} h {m} min', { h, m: m % 60 }) : t('{h} h', { h }))
  return t('{n} days', { n: Math.floor(h / 24) })
}

export function timeLeft(issue, now = Date.now()) {
  if (!isOpen(issue) || !issue.dueAt) return null
  const left = ms(issue.dueAt) - now
  const total = ms(issue.dueAt) - ms(issue.levelEnteredAt)
  return { ms: left, soon: left > 0 && left < 0.25 * total, overdue: left <= 0, text: t(left <= 0 ? '{time} overdue' : '{time} left', { time: duration(left) }) }
}

export const formatTime = (at) =>
  new Date(ms(at)).toLocaleString(dateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// "3 h ago" for notifications
export const ago = (at) => (Date.now() - ms(at) < 60000 ? t('just now') : t('{time} ago', { time: duration(Date.now() - ms(at)) }))

// A share such as 0.857 as "86%"
export const percent = (x) => `${num(Math.round(x * 100))}%`
