import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLoad } from '../api.js'
import { Empty, ErrorNote, IssueRow, Loading, PageTitle } from '../components/ui.jsx'

// Sprint 2: the issues escalated to the Principal. The full oversight dashboard is PB-11 (Should, Sprint 4).
export default function Oversight() {
  const { version } = useAuth()
  const { data, error, loading } = useLoad('/queue', [version])

  return (
    <>
      <PageTitle title="Escalated to you" sub="A department missed its deadline on each of these. Reassign it with a fresh deadline." />
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data?.length === 0 && <Empty>No department has missed a deadline. Try “+1 h” in the demo bar.</Empty>}
      {data?.length > 0 && (
        <ul className="space-y-3">
          {data.map((i) => (
            <IssueRow key={i.code} issue={i}>
              <Link to={`/issues/${i.code}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">Act now</Link>
            </IssueRow>
          ))}
        </ul>
      )}
    </>
  )
}
