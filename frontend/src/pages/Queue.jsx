import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABELS } from '../auth/roles.js'
import Placeholder from '../components/Placeholder.jsx'

const WHAT_YOU_DO = {
  TEACHER: 'Verify issues from your classroom and forward them to the Section Coordinator.',
  COORDINATOR: 'Approve forwarded issues and assign them to a department.',
  DEPT_STAFF: 'Work on assigned issues, update status and upload a proof photo when resolved.',
}

export default function Queue() {
  const { user } = useAuth()
  return (
    <Placeholder title={`My queue · ${ROLE_LABELS[user.role]}`} sprint={4}>
      {WHAT_YOU_DO[user.role]} Each issue shows the time left before it escalates.
    </Placeholder>
  )
}
