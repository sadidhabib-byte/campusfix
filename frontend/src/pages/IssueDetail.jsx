import { useParams } from 'react-router-dom'
import Placeholder from '../components/Placeholder.jsx'

export default function IssueDetail() {
  const { code } = useParams()
  return (
    <Placeholder title={`Issue ${code}`} sprint={4}>
      Timestamped timeline of every hand-off: Class Teacher → Section Coordinator → Department, including automatic
      escalations.
    </Placeholder>
  )
}
