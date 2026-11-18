import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useDemo } from '../mock/store.jsx'
import { Empty, IssueRow, PageTitle } from '../components/ui.jsx'

export default function MyIssues() {
  const { user } = useAuth()
  const { issues, now } = useDemo()
  const mine = issues.filter((i) => i.reporter === user.loginId).sort((a, b) => b.createdAt - a.createdAt)

  return (
    <>
      <PageTitle title="My issues" sub={`${mine.length} reported · newest first`}>
        <Link to="/report" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90">+ New issue</Link>
      </PageTitle>
      {mine.length === 0 ? (
        <Empty>You have not reported anything yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {mine.map((i) => <IssueRow key={i.code} issue={i} now={now} />)}
        </ul>
      )}
    </>
  )
}
