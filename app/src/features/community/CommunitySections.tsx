import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { useHashScroll } from '../../app/useHashScroll'
import { longVideos } from '../../config/site'
import { useCommunity } from '../../data/hooks'
import { ago, duration, followers, views } from '../../domain/format'
import type { Clip, Creator, TrendingPeriod } from '../../domain/types'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { FollowButton } from '../../parts/FollowButton'
import { ButtonLink } from '../../ui/Button'
import { Chips, type ChipOption } from '../../ui/Chips'
import { ClipCard } from '../../ui/ClipCard'
import { Facts } from '../../ui/Facts'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { Section } from '../../ui/Section'
import { usePhone } from '../../ui/useMediaQuery'
import { useNow } from '../../ui/useNow'
import { clipFacts } from '../../viewer/items'
import { FeatureCard } from './parts/FeatureCard'
import { useOpenClips } from './parts/useOpenClips'
import styles from './CommunitySections.module.css'

const PERIODS: readonly ChipOption<TrendingPeriod>[] = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

/** A video posted this recently wears the New pill. */
const NEW_FOR_MS = 3 * 60 * 60 * 1000

/** After "Trending" and "Nothing trending". */
const WHEN: Record<TrendingPeriod, string> = { day: 'today', week: 'this week', month: 'this month' }

/** Trending clips go in a row this long. */
const TRENDING = 5

/** What the community made: trending clips, longer videos, the newest plays and the creators behind them. A section with nothing in it is left out. */
export function CommunitySections() {
  const [period, setPeriod] = useState<TrendingPeriod>('week')
  const { data, error, retry } = useCommunity(period)
  const { session } = useSessionState()
  const open = useOpenClips()
  const phone = usePhone()
  const now = useNow()
  useHashScroll({ ready: Boolean(data), otherwise: 'clips' })

  if (!data && error !== undefined) return <DidNotLoad what="Clips" retry={retry} />

  const { trending = [], fragmovies = [], fresh = [], creators = [] } = data ?? {}
  if (data && trending.length + fragmovies.length + fresh.length === 0) return <NothingYet />

  const isMine = (clip: Clip) => clip.creator.id === session?.player.id

  return (
    <div className={styles.sections}>
      <Section
        id="clips"
        title={`Trending ${WHEN[period]}`}
        aside={<Chips label="Time range" options={PERIODS} value={period} onChange={setPeriod} scroll={phone} />}
      >
        {data && trending.length === 0 ? (
          <p className="soft">Nothing trending {WHEN[period]} yet.</p>
        ) : (
          <div className={styles.trending} aria-busy={!data}>
            {data
              ? trending.map((clip, index) => (
                  <ClipCard key={clip.id} clip={clip} rank={index + 1} own={isMine(clip)} facts={clipFacts(clip)} onOpen={() => open(trending, index)} />
                ))
              : // The first row keeps its place while it loads, so nothing on the page jumps.
                Array.from({ length: TRENDING }, (_, index) => (
                  <Frame key={index} ratio="9 / 16" radius="var(--r-row)" className={styles.waiting}>
                    {null}
                  </Frame>
                ))}
          </div>
        )}
      </Section>

      {fragmovies.length > 0 && <LongVideos clips={fragmovies} onOpen={(index) => open(fragmovies, index)} />}

      {fresh.length > 0 && (
        <Section id="fresh" title="Fresh from demos">
          <div className={styles.fresh}>
            {fresh.map((clip, index) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                shape="wide"
                own={isMine(clip)}
                isNew={now - Date.parse(clip.postedAt) < NEW_FOR_MS}
                facts={[clip.creator.name, ago(clip.postedAt, now)]}
                onOpen={() => open(fresh, index)}
              />
            ))}
          </div>
        </Section>
      )}

      {creators.length > 0 && (
        <Section id="creators" title="Creators">
          <ul className={styles.creators}>
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} self={creator.id === session?.player.id} />
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

/** Before anyone posted: what will be here, and for a player the way to be the first. */
function NothingYet() {
  const { session } = useSessionState()
  const plays = pathTo('plays')
  return (
    <Section id="clips" title="No clips yet.">
      <div className={styles.nothing}>
        <p className="soft">Post a play and it shows up here.</p>
        {session && plays && (
          <ButtonLink to={plays} variant="next">
            Go to My plays
          </ButtonLink>
        )}
      </div>
    </Section>
  )
}

/** The most watched one big, the next ones listed beside it. */
function LongVideos({ clips, onOpen }: { clips: readonly Clip[]; onOpen: (index: number) => void }) {
  const [top, ...rest] = clips
  if (!top) return null
  return (
    <Section id="videos" title={longVideos}>
      <div className={styles.long}>
        <FeatureCard clip={top} facts={clipFacts(top)} onOpen={() => onOpen(0)} />
        <ol className={styles.ranked}>
          {rest.map((clip, index) => (
            <li key={clip.id}>
              <button
                type="button"
                className={styles.row}
                onClick={() => onOpen(index + 1)}
                aria-label={`Watch ${clip.title} by ${clip.creator.name}, ${views(clip.views)}, ${duration(clip.durationSec)}`}
              >
                <span aria-hidden="true" className={`${styles.rank} num`}>
                  {index + 2}
                </span>
                <Frame ratio="16 / 9" radius="var(--r-md)">
                  <Picture picture={clip.picture} alt="" />
                  <Pill numeric className={styles.rowDuration}>
                    {duration(clip.durationSec)}
                  </Pill>
                </Frame>
                <span className={styles.rowText}>
                  <span className={styles.rowTitle}>{clip.title}</span>
                  <Facts facts={[clip.creator.name, views(clip.views)]} layout="ends" className={styles.rowMeta} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}

/** A creator's portrait and name open their page; Follow sits over that link. */
function CreatorCard({ creator, self }: { creator: Creator; self: boolean }) {
  const to = pathTo('creator', { creatorId: creator.id })
  return (
    <li className={styles.creator}>
      <Frame ratio="1 / 1" radius="var(--r-row)">
        {creator.avatar ? (
          <Picture picture={{ ...creator.avatar, focus: creator.avatar.focus ?? '50% 25%' }} alt="" />
        ) : (
          <span aria-hidden="true" className={styles.initial}>
            {creator.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </Frame>
      <div className={styles.creatorRow}>
        <div className={styles.creatorText}>
          <p className={styles.creatorName}>
            {to ? (
              <Link to={to} className={styles.creatorLink}>
                {creator.name}
              </Link>
            ) : (
              creator.name
            )}
          </p>
          <p className={`${styles.creatorMeta} num`}>{followers(creator.followers)}</p>
        </div>
        {!self && (
          <span className={styles.follow}>
            <FollowButton creator={creator} />
          </span>
        )}
      </div>
    </li>
  )
}
