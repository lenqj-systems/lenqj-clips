import { useParams } from 'react-router-dom'
import { InviteView } from './parts/InviteView'

/** The link into a team. */
export default function TeamJoinPage() {
  const { code = '' } = useParams()
  return <InviteView code={code} />
}
