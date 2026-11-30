import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLoad } from '../api.js'
import { Empty, ErrorNote, IssueRow, Loading, PageTitle } from '../components/ui.jsx'

const TITLE = {
  TEACHER: (u) => [`L1 queue · Class ${u.classroom}`, 'Verify issues from your class and forward them to the Section Coordinator.'],
  COORDINATOR: (u) => [`L2 queue · ${u.section} section`, 'Assign verified issues to the department that fixes them.'],
  DEPT_STAFF: (u) => [`L3 queue · ${u.department}`, 'Start work on assigned issues and resolve them with a proof photo.'],
}

export default function Queue() {
  const { user, version } = useAuth()
  const { data, error, loading } = useLoad('/queue', [version])
  const [title, sub] = TITLE[user.role](user)

  return (
    <>
      <PageTitle title={title} sub={`${sub} Sorted by time left before escalation.`} />
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data?.length === 0 && <Empty>Nothing waiting for you. 🎉</Empty>}
      {data?.length > 0 && (
        <ul className="space-y-3">
          {data.map((i) => (
            <IssueRow key={i.code} issue={i}>
              <Link to={`/issues/${i.code}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">Open</Link>
            </IssueRow>
          ))}
        </ul>
      )}
    </>
  )
}
