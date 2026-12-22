import { useParams } from 'react-router-dom'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { ago, compact, count, dots, views } from '../../domain/format'
import type { PublicProfile } from '../../domain/social'
import { Missing } from '../../parts/Missing'
import { ClipCard } from '../../ui/ClipCard'
import { cx } from '../../ui/cx'
import { Section } from '../../ui/Section'
import { useNow } from '../../ui/useNow'
import { PersonHeader } from '../community/parts/PersonHeader'
import { TallShelf, WideShelf } from '../community/parts/Shelves'
import { useOpenClips } from '../community/parts/useOpenClips'
import { usePublicProfile } from '../community/useSocial'
import { personLine, repLine, viewsAndRep } from '../community/words'
import NotFoundPage from '../not-found/NotFoundPage'
import { isReservedHandle } from './reservedHandles'
import { StatStrip } from './StatStrip'
import { usePageShows } from './usePageShows'
import styles from './ProfilePage.module.css'

/** A player's public page at their handle, "lenqj.gg/frostbyte". The site's own words are never a handle. */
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

function ProfileView({ profile }: { profile: PublicProfile }) {
  const { player, plays, montages } = profile
  const { session } = useSessionState()
  const open = useOpenClips()
  const now = useNow()
  const self = session?.player.id === player.id
  // The player sees their own page as visitors do: only the parts they chose to show.
  const shows = usePageShows(self).data
  const stats = !self || shows?.showStats ? profile.stats : undefined
  const trust = !self || shows?.showTrust ? profile.trust : undefined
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
        {(stats || trust) && (
          <Section title="Stats" aside={stats && <span className={cx(styles.matches, 'num')}>{count(stats.matches, 'match', 'matches')}</span>}>
            <StatStrip stats={stats} trust={trust} />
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
          phoneLine={(clip) => dots(views(clip.views), ago(clip.postedAt, now))}
          onOpen={(index) => open(montages, index)}
        />
        {!plays.length && !montages.length && <p className={styles.empty}>Nothing posted yet.</p>}
      </div>
    </div>
  )
}
