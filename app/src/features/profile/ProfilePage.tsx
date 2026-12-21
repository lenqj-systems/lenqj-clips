import { useParams } from 'react-router-dom'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { ago, compact, count } from '../../domain/format'
import type { PublicProfile } from '../../domain/social'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Section } from '../../ui/Section'
import { useNow } from '../../ui/useNow'
import { Missing } from '../community/parts/Missing'
import { PersonHeader } from '../community/parts/PersonHeader'
import { TallShelf, WideShelf } from '../community/parts/Shelves'
import { useOpenClips } from '../community/parts/useOpenClips'
import { usePublicProfile } from '../community/useSocial'
import { personLine, repLine, viewsAndRep } from '../community/words'
import NotFoundPage from '../not-found/NotFoundPage'
import { isReservedHandle } from './reservedHandles'
import { StatStrip } from './StatStrip'
import styles from './ProfilePage.module.css'

/** A player's public page at their handle, "lenqj.gg/frostbyte". The site's own words are never a handle. */
export default function ProfilePage() {
  const { handle = '' } = useParams()
  return isReservedHandle(handle) ? <NotFoundPage /> : <Profile handle={handle} />
}

function Profile({ handle }: { handle: string }) {
  const { data, loading, error } = usePublicProfile(handle)
  // While another player's answer is still on screen, this one is loading.
  const profile = data?.player.id === handle.toLowerCase() ? data : undefined
  usePageTitle(profile?.player.name)
  if (!profile) return <Missing waiting={loading || Boolean(data)} error={error} />
  return <ProfileView profile={profile} />
}

function ProfileView({ profile }: { profile: PublicProfile }) {
  const { player, plays, montages, stats } = profile
  const { session } = useSessionState()
  const open = useOpenClips()
  const now = useNow()
  const self = session?.player.id === player.id
  const best = [...plays].sort((a, b) => b.rep - a.rep)[0]

  return (
    <div className={cx('page', styles.page)}>
      <PersonHeader
        person={player}
        line={personLine(player.followers, [
          [plays.length, 'play'],
          [montages.length, 'montage'],
        ])}
        self={self}
        aside={
          best && (
            <ClipCard
              clip={best}
              shape="wide"
              badge="Best play"
              own={self}
              line={viewsAndRep(best)}
              onOpen={() => open(plays, plays.indexOf(best))}
            />
          )
        }
      />
      <div className={styles.sections}>
        {stats && (
          <Section title="Stats" aside={<span className={cx(styles.matches, 'num')}>{count(stats.matches, 'match', 'matches')}</span>}>
            <StatStrip stats={stats} />
          </Section>
        )}
        <TallShelf
          title="Plays"
          clips={plays}
          own={self}
          line={repLine}
          phoneLine={(clip) => `${compact(clip.rep)} +rep`}
          onOpen={(index) => open(plays, index)}
        />
        <WideShelf
          title="Montages"
          clips={montages}
          own={self}
          line={viewsAndRep}
          phoneLine={(clip) => `${compact(clip.views)} views · ${ago(clip.postedAt, now)}`}
          onOpen={(index) => open(montages, index)}
        />
        {!plays.length && !montages.length && <p className={styles.empty}>Nothing posted yet.</p>}
      </div>
    </div>
  )
}
