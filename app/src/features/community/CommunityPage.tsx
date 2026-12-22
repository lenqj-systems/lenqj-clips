import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useLibrary } from '../../data/hooks'
import { count } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import { Icon } from '../../ui/Icon'
import { Keyline } from '../../ui/Keyline'
import { Frame, Picture } from '../../ui/Picture'
import { CommunitySections } from './CommunitySections'
import { CommunityFrame } from './parts/CommunityFrame'
import styles from './CommunityPage.module.css'

/** What everyone posted. Open to visitors; a signed-in player lands here. */
export default function CommunityPage() {
  const { session } = useSessionState()
  return (
    <CommunityFrame>
      {session && <NewPlays />}
      <CommunitySections />
    </CommunityFrame>
  )
}

/** The plays the server just cut, one tap away from wherever the player starts. */
function NewPlays() {
  const { data } = useLibrary()
  const plays = pathTo('plays')
  const match = data?.matches.find((candidate) => candidate.isNew)
  if (!match || !plays) return null

  return (
    <Link to={plays} className={styles.news}>
      <Keyline className={styles.newsThumb}>
        <Frame ratio="16 / 9" radius={6}>
          <Picture picture={match.picture} alt="" />
        </Frame>
      </Keyline>
      <span className={styles.newsText}>
        <span className={styles.newsTitle}>
          {count(match.playIds.length, 'new play', 'new plays')} from <span className={styles.keep}>{matchTitle(match)}</span>
        </span>
        {match.montage && <span className={styles.newsMeta}>Your montage is ready too</span>}
      </span>
      <span className={styles.newsGo}>
        {match.playIds.length > 1 || match.montage ? 'See them' : 'See it'}
        <Icon name="arrow" size={16} />
      </span>
    </Link>
  )
}
