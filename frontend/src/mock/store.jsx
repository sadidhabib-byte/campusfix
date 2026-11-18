import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'
import { DEFAULT_DEADLINE_HOURS, DEPARTMENT_OF, SECTION_OF, USERS, initialIssues } from './data.js'
import { suggest } from './ai.js'
import { isOpen } from './format.js'

// Clickable-draft state: issues, notifications, deadlines and a demo clock that can be fast-forwarded.
// Kept in the browser only (localStorage); the real API replaces this from Sprint 2.
const STORAGE_KEY = 'campusfix.demo.v1'
const H = 3600 * 1000
const DemoContext = createContext(null)

const nameOf = (loginId) => USERS.find((u) => u.loginId === loginId)?.name || loginId

function freshState() {
  const now = Date.now()
  return { offset: 0, deadlines: DEFAULT_DEADLINE_HOURS, issues: initialIssues(now), notifications: [], nextId: 8 }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.issues) return saved
  } catch {
    // fall through to a fresh demo
  }
  return freshState()
}

function notify(state, to, issue, text, at) {
  state.notifications = [{ id: `${at}-${Math.random()}`, to, code: issue.code, text, at, read: false }, ...state.notifications]
}

function enterLevel(state, issue, level, at) {
  issue.level = level
  issue.levelEnteredAt = at
  issue.dueAt = level === 'PRINCIPAL' ? null : at + state.deadlines[issue.priority] * H
}

// Move every overdue open issue up the hierarchy (FR-09). Loops so a big jump can pass several levels.
function escalate(state, now) {
  for (const issue of state.issues) {
    while (isOpen(issue) && !issue.hidden && issue.dueAt && issue.dueAt <= now) {
      const at = issue.dueAt
      const hours = state.deadlines[issue.priority]
      issue.escalations += 1
      if (issue.level === 'L1_CLASS_TEACHER') {
        issue.status = 'FORWARDED'
        enterLevel(state, issue, 'L2_COORDINATOR', at)
        issue.events.push({ type: 'ESCALATED', at, actor: 'System', note: `Class Teacher missed the ${hours} h deadline; sent to the Section Coordinator` })
        notify(state, `teacher-${issue.classroom.toLowerCase()}`, issue, `${issue.code} was escalated: you missed its deadline`, at)
      } else if (issue.level === 'L2_COORDINATOR') {
        issue.department = DEPARTMENT_OF[issue.category]
        issue.status = 'ASSIGNED'
        enterLevel(state, issue, 'L3_DEPARTMENT', at)
        issue.events.push({ type: 'ESCALATED', at, actor: 'System', note: `Coordinator missed the ${hours} h deadline; auto-assigned to ${issue.department}` })
        notify(state, 'principal', issue, `${issue.code} auto-assigned after the Coordinator missed the deadline`, at)
      } else {
        enterLevel(state, issue, 'PRINCIPAL', at)
        issue.events.push({ type: 'ESCALATED', at, actor: 'System', note: `${issue.department} missed the ${hours} h deadline; escalated to the Principal` })
        notify(state, 'principal', issue, `${issue.code} escalated to you: ${issue.department} missed the deadline`, at)
      }
      notify(state, issue.reporter, issue, `${issue.code} moved up a level after a missed deadline`, at)
    }
  }
}

function reducer(prev, { type, now, user, payload = {} }) {
  if (type === 'RESET') return freshState()
  const state = structuredClone(prev)
  const issue = payload.code && state.issues.find((i) => i.code === payload.code)
  const log = (t, extra = {}) => issue.events.push({ type: t, at: now, actor: user?.name || 'System', ...extra })

  switch (type) {
    case 'TICK':
      break
    case 'ADVANCE':
      state.offset += payload.hours * H
      escalate(state, now + payload.hours * H)
      return state
    case 'CREATE': {
      const code = `CF-${String(state.nextId).padStart(4, '0')}`
      state.nextId += 1
      const ai = suggest(`${payload.title} ${payload.description}`)
      const byTeacher = user.role === 'TEACHER'
      const created = {
        code, title: payload.title, description: payload.description, location: payload.location,
        classroom: user.classroom, reporter: user.loginId, category: payload.category, priority: payload.priority,
        aiCategory: ai?.category, status: byTeacher ? 'FORWARDED' : 'SUBMITTED', photos: payload.photos || [],
        events: [{ type: 'CREATED', at: now, actor: user.name, note: byTeacher ? 'Reported by a teacher, so it starts at L2' : undefined }],
        upvoters: [], escalations: 0, hidden: false, createdAt: now,
      }
      enterLevel(state, created, byTeacher ? 'L2_COORDINATOR' : 'L1_CLASS_TEACHER', now)
      state.issues.unshift(created)
      notify(state, byTeacher ? `coord-${SECTION_OF[user.classroom].toLowerCase()}` : `teacher-${user.classroom.toLowerCase()}`,
        created, `New issue ${code} is waiting for you`, now)
      break
    }
    case 'FORWARD':
      if (payload.priority && payload.priority !== issue.priority) {
        log('PRIORITY', { note: `${issue.priority} → ${payload.priority}` })
        issue.priority = payload.priority
      }
      issue.status = 'FORWARDED'
      enterLevel(state, issue, 'L2_COORDINATOR', now)
      log('FORWARDED', { note: payload.note })
      notify(state, issue.reporter, issue, `${issue.code} was verified and forwarded`, now)
      notify(state, `coord-${SECTION_OF[issue.classroom].toLowerCase()}`, issue, `New issue ${issue.code} is waiting for you`, now)
      break
    case 'ASSIGN':
    case 'REASSIGN':
      issue.department = payload.department
      issue.status = 'ASSIGNED'
      enterLevel(state, issue, 'L3_DEPARTMENT', now)
      log(type === 'ASSIGN' ? 'ASSIGNED' : 'REASSIGNED', { note: `Assigned to ${payload.department}` })
      notify(state, issue.reporter, issue, `${issue.code} was assigned to ${payload.department}`, now)
      break
    case 'START':
      issue.status = 'IN_PROGRESS'
      log('IN_PROGRESS')
      notify(state, issue.reporter, issue, `Work started on ${issue.code}`, now)
      break
    case 'RESOLVE':
      issue.status = 'RESOLVED'
      issue.resolvedAt = now
      issue.dueAt = null
      if (payload.proof) issue.photos.push(payload.proof)
      log('RESOLVED', { note: payload.note || (payload.proof ? 'Proof photo attached' : undefined) })
      notify(state, issue.reporter, issue, `${issue.code} is resolved`, now)
      break
    case 'REJECT':
      issue.status = 'REJECTED'
      issue.dueAt = null
      log('REJECTED', { note: payload.reason })
      notify(state, issue.reporter, issue, `${issue.code} was rejected: ${payload.reason}`, now)
      break
    case 'UPVOTE': {
      const has = issue.upvoters.includes(user.loginId)
      issue.upvoters = has ? issue.upvoters.filter((u) => u !== user.loginId) : [...issue.upvoters, user.loginId]
      break
    }
    case 'MODERATE':
      if (payload.decision === 'hide') issue.hidden = true
      issue.flag = null
      issue.events.push({ type: 'MODERATED', at: now, actor: user.name, note: payload.decision === 'hide' ? 'Hidden by admin' : 'Approved by admin' })
      break
    case 'DEADLINE':
      state.deadlines = { ...state.deadlines, [payload.priority]: payload.hours }
      break
    case 'READ':
      state.notifications = state.notifications.map((n) => (n.to === user.loginId ? { ...n, read: true } : n))
      return state
    default:
      return prev
  }
  escalate(state, now)
  return state
}

export function DemoProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage full (large photos) or blocked: the demo keeps working in memory
    }
  }, [state])

  // Real time keeps passing too: re-check deadlines every 20 s.
  useEffect(() => {
    const t = setInterval(() => dispatch({ type: 'TICK', now: Date.now() + state.offset }), 20000)
    return () => clearInterval(t)
  }, [state.offset])

  const now = Date.now() + state.offset
  const act = useCallback((type, user, payload) => dispatch({ type, user, payload, now: Date.now() + state.offset }), [state.offset])

  const value = useMemo(() => ({ ...state, now, act, nameOf }), [state, now, act])
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useDemo = () => useContext(DemoContext)

// Which issues sit in this user's queue (FR-08).
// eslint-disable-next-line react-refresh/only-export-components
export function inQueue(user, issue) {
  if (!isOpen(issue) || issue.hidden) return false
  if (user.role === 'TEACHER') return issue.level === 'L1_CLASS_TEACHER' && issue.classroom === user.classroom
  if (user.role === 'COORDINATOR') return issue.level === 'L2_COORDINATOR' && SECTION_OF[issue.classroom] === user.section
  if (user.role === 'DEPT_STAFF') return issue.level === 'L3_DEPARTMENT' && issue.department === user.department
  if (user.role === 'PRINCIPAL') return issue.level === 'PRINCIPAL'
  return false
}
