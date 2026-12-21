import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireRole from './auth/RequireRole.jsx'
import { useAuth } from './auth/AuthContext.jsx'
import { CAN_REPORT, HAS_QUEUE, HOME_BY_ROLE, ROLES } from './auth/roles.js'
import Login from './pages/Login.jsx'
import ReportIssue from './pages/ReportIssue.jsx'
import MyIssues from './pages/MyIssues.jsx'
import IssueDetail from './pages/IssueDetail.jsx'
import Queue from './pages/Queue.jsx'
import Oversight from './pages/Oversight.jsx'
import Admin from './pages/Admin.jsx'
import ServerSetup from './pages/ServerSetup.jsx'
import { needsServer } from './api.js'

function Home() {
  const { user } = useAuth()
  return <Navigate to={user ? HOME_BY_ROLE[user.role] : '/login'} replace />
}

export default function App() {
  if (needsServer()) return <ServerSetup />
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/server" element={<ServerSetup />} />
      <Route element={<RequireRole><Layout /></RequireRole>}>
        <Route index element={<Home />} />
        <Route path="report" element={<RequireRole roles={CAN_REPORT}><ReportIssue /></RequireRole>} />
        <Route path="my-issues" element={<RequireRole roles={CAN_REPORT}><MyIssues /></RequireRole>} />
        <Route path="queue" element={<RequireRole roles={HAS_QUEUE}><Queue /></RequireRole>} />
        <Route path="oversight" element={<RequireRole roles={[ROLES.PRINCIPAL]}><Oversight /></RequireRole>} />
        <Route path="admin" element={<RequireRole roles={[ROLES.ADMIN]}><Admin /></RequireRole>} />
        <Route path="issues/:code" element={<IssueDetail />} />
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  )
}
