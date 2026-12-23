import { useParams } from 'react-router-dom'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { count } from '../../domain/format'
import type { ProfileStats, PublicProfile } from '../../domain/social'
import type { TrustLevel } from '../../domain/stats'
import { Missing } from '../../parts/Missing'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Empty } from '../../ui/Empty'
import { Section } from '../../ui/Section'
import { Tiles, type Tile } from '../../ui/Tiles'
import { PersonHeader } from '../community/parts/PersonHeader'
import { PostOne } from '../community/parts/PostOne'
import { TallShelf, WideShelf } from '../community/parts/Shelves'
import { useOpenClips } from '../community/parts/useOpenClips'
import { usePublicProfile } from '../community/useSocial'
import { repFacts, viewsAndRep } from '../community/words'
import NotFoundPage from '../not-found/NotFoundPage'
import { isReservedHandle } from './reservedHandles'
import { usePageShows } from './usePageShows'
import styles from './ProfilePage.module.css'

/** A player's public page at their handle, "/frostbyte". The site's own words are never a handle. */
export default function ProfilePage() {
  const { handle = '' } = useParams()
  return isReservedHandle(handle) ? <NotFoundPage /> : <Profile handle={handle} />
}

function Profile({ handle }: { handle: string }) {
  const { data, loading, error, retry } = usePublicProfile(handle)
  // While another player's answer is still on screen, this one is loading.
  const profile = data?.player.id === handle.toLowerCase() ? data : undefined
  usePageTitle(profile?.player.name)
  if (!profile) return <Missing waiting={loading || Boolean(data)} error={error} retry={retry} />
  return <ProfileView profile={profile} />
}

const TRUST: Readonly<Record<TrustLevel, string>> = { low: 'Low', fair: 'Fair', good: 'Good', high: 'High' }

/** What the player shows of their numbers; trust last, as our estimate. */
function numbers(stats: ProfileStats | undefined, trust: TrustLevel | undefined): Tile[] {
  return [
    ...(stats
      ? [
          { label: 'Rating', value: stats.rating.toFixed(2) },
          { label: 'K/D', value: stats.kd.toFixed(2) },
          { label: 'ADR', value: String(Math.round(stats.adr)) },
          { label: 'Headshots', value: `${Math.round(stats.headshotPercent)}%` },
          { label: 'Win rate', value: `${Math.round(stats.winPercent)}%` },
        ]
      : []),
    ...(trust ? [{ label: 'Trust', value: TRUST[trust], sub: 'Our estimate' }] : []),
  ]
}

function ProfileView({ profile }: { profile: PublicProfile }) {
  const { player, plays, montages } = profile
  const { session } = useSessionState()
  const open = useOpenClips()
  const self = session?.player.id === player.id
  // The player sees their own page as visitors do: only the parts they chose to show.
  const shows = usePageShows(self).data
  const stats = !self || shows?.showStats ? profile.stats : undefined
  const trust = !self || shows?.showTrust ? profile.trust : undefined
  // Beside the name when there are more to choose from: a single play is already under Plays.
  const best = plays.length > 1 ? [...plays].sort((a, b) => b.rep - a.rep)[0] : undefined

  return (
    <div className={cx('page', styles.page)}>
      <PersonHeader
        person={player}
        self={self}
        aside={
          best && (
            <ClipCard
              clip={best}
              shape="wide"
              badge="Best play"
              own={self}
              facts={viewsAndRep(best)}
              onOpen={() => open(plays, plays.indexOf(best))}
            />
          )
        }
      />
      <div className={styles.sections}>
        {(stats || trust) && (
          <Section title="Stats" aside={stats && <span className={cx(styles.matches, 'num')}>{count(stats.matches, 'match', 'matches')}</span>}>
            <Tiles tiles={numbers(stats, trust)} framed />
          </Section>
        )}
        <TallShelf
          title="Plays"
          clips={plays}
          own={self}
          facts={repFacts}
          onOpen={(index) => open(plays, index)}
        />
        <WideShelf
          title="Montages"
          clips={montages}
          own={self}
          facts={viewsAndRep}
          onOpen={(index) => open(montages, index)}
        />
        {!plays.length && !montages.length && (self ? <PostOne /> : <Empty line="Nothing posted yet." />)}
      </div>
    </div>
  )
}
