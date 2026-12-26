import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLoad } from '../api.js'
import { useT } from '../i18n/index.jsx'
import { name } from '../i18n/server.js'
import { Empty, ErrorNote, IssueRow, Loading, PageTitle } from '../components/ui.jsx'

const TITLE = {
  TEACHER: (u, t) => [t('L1 queue · Class {name}', { name: name(u.classroom) }), t('Verify issues from your class and forward them to the Section Coordinator.')],
  COORDINATOR: (u, t) => [t('L2 queue · {name} section', { name: name(u.section) }), t('Assign verified issues to the department that fixes them.')],
  DEPT_STAFF: (u, t) => [t('L3 queue · {name}', { name: name(u.department) }), t('Start work on assigned issues and resolve them with a proof photo.')],
}

export default function Queue() {
  const { user, version } = useAuth()
  const { data, error, loading } = useLoad('/queue', [version])
  const { t } = useT()
  const [title, sub] = TITLE[user.role](user, t)

  return (
    <>
      <PageTitle title={title} sub={`${sub} ${t('Sorted by time left before escalation.')}`} />
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data?.length === 0 && <Empty>{t('Nothing waiting for you. 🎉')}</Empty>}
      {data?.length > 0 && (
        <ul className="space-y-3">
          {data.map((i) => (
            <IssueRow key={i.code} issue={i}>
              <Link to={`/issues/${i.code}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark">{t('Open')}</Link>
            </IssueRow>
          ))}
        </ul>
      )}
    </>
  )
}
