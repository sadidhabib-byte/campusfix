import { Link } from 'react-router-dom'
import { inQueue, useDemo } from '../mock/store.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { LEVEL_LABEL, isOpen, timeLeft } from '../mock/format.js'
import { Empty, IssueRow, PageTitle } from '../components/ui.jsx'

const LEVELS = ['L1_CLASS_TEACHER', 'L2_COORDINATOR', 'L3_DEPARTMENT', 'PRINCIPAL']

export default function Oversight() {
  const { user } = useAuth()
  const { issues, now } = useDemo()
  const open = issues.filter((i) => isOpen(i) && !i.hidden)
  const mine = open.filter((i) => inQueue(user, i))
  const escalated = open.filter((i) => i.escalations > 0 && !inQueue(user, i))
  const dueSoon = open.filter((i) => {
    const t = timeLeft(i, now)
    return t && t.ms < 0.25 * (i.dueAt - i.levelEnteredAt)
  })

  return (
    <>
      <PageTitle title="Principal oversight" sub="Every open issue across the school, and every missed deadline." />
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LEVELS.map((l) => (
          <div key={l} className={`rounded-xl border p-4 ${l === 'PRINCIPAL' ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
            <p className="text-3xl font-bold">{open.filter((i) => i.level === l).length}</p>
            <p className="text-sm text-slate-500">open at {LEVEL_LABEL[l]}</p>
          </div>
        ))}
      </div>

      <h2 className="mb-3 font-semibold">Escalated to you</h2>
      {mine.length === 0 ? (
        <Empty>No department has missed a deadline. Try the “+1 h” button in the demo bar.</Empty>
      ) : (
        <ul className="space-y-3">
          {mine.map((i) => (
            <IssueRow key={i.code} issue={i} now={now}>
              <Link to={`/issues/${i.code}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">Act now</Link>
            </IssueRow>
          ))}
        </ul>
      )}

      <h2 className="mb-3 mt-8 font-semibold">Escalated earlier, still open</h2>
      {escalated.length === 0 ? <Empty>None.</Empty> : (
        <ul className="space-y-3">{escalated.map((i) => <IssueRow key={i.code} issue={i} now={now} />)}</ul>
      )}

      <h2 className="mb-3 mt-8 font-semibold">Close to their deadline (last 25%)</h2>
      {dueSoon.length === 0 ? <Empty>None.</Empty> : (
        <ul className="space-y-3">{dueSoon.map((i) => <IssueRow key={i.code} issue={i} now={now} />)}</ul>
      )}
    </>
  )
}
