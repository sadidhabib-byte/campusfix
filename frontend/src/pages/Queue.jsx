import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { inQueue, useDemo } from '../mock/store.jsx'
import { DEPARTMENT_OF } from '../mock/data.js'
import { Badge, Button, Empty, IssueRow, PageTitle } from '../components/ui.jsx'

const TITLE = {
  TEACHER: (u) => [`L1 queue · Class ${u.classroom}`, 'Verify issues from your class and forward them to the Section Coordinator.'],
  COORDINATOR: (u) => [`L2 queue · ${u.section} section`, 'Assign verified issues to the department that fixes them.'],
  DEPT_STAFF: (u) => [`L3 queue · ${u.department}`, 'Start work on assigned issues and resolve them with a proof photo.'],
}

export default function Queue() {
  const { user } = useAuth()
  const { issues, now, act } = useDemo()
  const [title, sub] = TITLE[user.role](user)
  // Oldest deadline first, so the issue closest to escalating is on top
  const queue = issues.filter((i) => inQueue(user, i)).sort((a, b) => a.dueAt - b.dueAt)
  const flagged = (i) => i.flag && <Badge className="bg-red-50 text-red-700">Flagged: {i.flag}</Badge>

  const quick = (i) => {
    if (user.role === 'TEACHER') return <Button onClick={() => act('FORWARD', user, { code: i.code })}>Forward</Button>
    if (user.role === 'COORDINATOR') {
      const dept = DEPARTMENT_OF[i.aiCategory || i.category]
      return <Button onClick={() => act('ASSIGN', user, { code: i.code, department: dept })}>Assign to {dept}</Button>
    }
    if (i.status === 'ASSIGNED') return <Button onClick={() => act('START', user, { code: i.code })}>Start work</Button>
    return null
  }

  return (
    <>
      <PageTitle title={title} sub={`${sub} Sorted by time left before escalation.`} />
      {queue.length === 0 ? (
        <Empty>Nothing waiting for you. 🎉</Empty>
      ) : (
        <ul className="space-y-3">
          {queue.map((i) => (
            <IssueRow key={i.code} issue={i} now={now}>
              {flagged(i)}
              {quick(i)}
              <Link to={`/issues/${i.code}`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-100">Open</Link>
            </IssueRow>
          ))}
        </ul>
      )}
    </>
  )
}
