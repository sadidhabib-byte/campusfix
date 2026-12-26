import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLoad } from '../api.js'
import { useT } from '../i18n/index.jsx'
import { Empty, ErrorNote, IssueRow, Loading, PageTitle } from '../components/ui.jsx'

export default function MyIssues() {
  const { t } = useT()
  const { version } = useAuth()
  const { data, error, loading } = useLoad('/issues', [version])

  return (
    <>
      <PageTitle title={t('My issues')} sub={data ? t('{n} reported · newest first', { n: data.length }) : null}>
        <Link to="/report" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">{t('+ New issue')}</Link>
      </PageTitle>
      {loading && <Loading />}
      {error && <ErrorNote error={error} />}
      {data?.length === 0 && <Empty>{t('You have not reported anything yet.')}</Empty>}
      {data?.length > 0 && (
        <ul className="space-y-3">
          {data.map((i) => <IssueRow key={i.code} issue={i} />)}
        </ul>
      )}
    </>
  )
}
