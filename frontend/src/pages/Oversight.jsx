import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLoad } from '../api.js'
import { LEVEL_LABEL, formatTime } from '../lib/format.js'
import { useT } from '../i18n/index.jsx'
import { name } from '../i18n/server.js'
import { Empty, ErrorNote, IssueRow, Loading, PageTitle, PriorityBadge } from '../components/ui.jsx'

const LEVELS = ['L1_CLASS_TEACHER', 'L2_COORDINATOR', 'L3_DEPARTMENT', 'PRINCIPAL']

function Stat({ value, label, warn }) {
  const { num } = useT()
  return (
    <div className={`rounded-xl border p-4 ${warn ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <p className="text-3xl font-bold">{num(value)}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}

// PB-11: the Principal's view of the whole school: where issues are, who missed deadlines, what is about to slip
export default function Oversight() {
  const { t } = useT()
  const { version } = useAuth()
  const queue = useLoad('/queue', [version])
  const board = useLoad('/oversight', [version])

  if (queue.loading || board.loading) return <Loading />
  if (queue.error || board.error) return <ErrorNote error={queue.error || board.error} />
  const { openByLevel, totals, missed, dueSoon } = board.data

  return (
    <>
      <PageTitle title={t('Principal oversight')} sub={t('Every open issue in the school, every missed deadline, and what is close to its deadline.')} />

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {LEVELS.map((l) => (
          <Stat key={l} value={openByLevel[l]} label={t('open at {level}', { level: t(LEVEL_LABEL[l]) })} warn={l === 'PRINCIPAL' && openByLevel[l] > 0} />
        ))}
        <Stat value={totals.open} label={t('open in total')} />
        <Stat value={totals.resolved} label={t('resolved')} />
        <Stat value={totals.avgHoursToResolve ?? '–'} label={t('average hours to resolve')} />
        <Stat value={missed.length} label={t('recent missed deadlines')} warn={missed.length > 0} />
      </div>

      <h2 className="mb-3 font-semibold">{t('Escalated to you')}</h2>
      {queue.data.length === 0 ? (
        <Empty>{t('No department has missed a deadline. Try “+1 h” in the demo bar.')}</Empty>
      ) : (
        <ul className="space-y-3">
          {queue.data.map((i) => (
            <IssueRow key={i.code} issue={i}>
              <Link to={`/issues/${i.code}`} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">{t('Act now')}</Link>
            </IssueRow>
          ))}
        </ul>
      )}

      <h2 className="mb-3 mt-8 font-semibold">{t('Who missed which deadline')}</h2>
      {missed.length === 0 ? (
        <Empty>{t('No missed deadlines yet.')}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">{t('Issue')}</th><th className="p-3">{t('Missed by')}</th><th className="p-3">{t('Level')}</th>
                <th className="p-3">{t('Moved to')}</th><th className="p-3">{t('When')}</th>
              </tr>
            </thead>
            <tbody>
              {missed.map((m, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="p-3">
                    <Link to={`/issues/${m.code}`} className="font-semibold hover:text-brand">{m.code}</Link>{' '}
                    <span className="text-slate-600">{m.title}</span> <PriorityBadge priority={m.priority} />
                  </td>
                  <td className="p-3 font-medium text-escalated">{name(m.who)}</td>
                  <td className="p-3 text-slate-600">{name(m.owner)}</td>
                  <td className="p-3 text-slate-600">{t(LEVEL_LABEL[m.movedTo])}</td>
                  <td className="p-3 text-slate-500">{formatTime(m.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mb-3 mt-8 font-semibold">{t('Close to their deadline (last 25%)')}</h2>
      {dueSoon.length === 0 ? <Empty>{t('Nothing is about to slip.')}</Empty> : (
        <ul className="space-y-3">{dueSoon.map((i) => <IssueRow key={i.code} issue={i} />)}</ul>
      )}
    </>
  )
}
