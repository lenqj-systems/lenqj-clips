import { useState } from 'react'
import { useHashScroll } from '../../app/useHashScroll'
import { useCommunity } from '../../data/hooks'
import { ago, compact, duration } from '../../domain/format'
import type { Clip, Creator, TrendingPeriod } from '../../domain/types'
import { FollowButton } from '../../parts/FollowButton'
import { Chips, type ChipOption } from '../../ui/Chips'
import { ClipCard } from '../../ui/ClipCard'
import { LowerThird } from '../../ui/LowerThird'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { Section } from '../../ui/Section'
import { useNow } from '../../ui/useNow'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { clipItem, clipLine } from '../../viewer/items'
import styles from './CommunitySections.module.css'

const PERIODS: readonly ChipOption<TrendingPeriod>[] = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

/** A video posted this recently wears the New pill. */
const NEW_FOR_MS = 3 * 60 * 60 * 1000

const TRENDING_TITLE: Record<TrendingPeriod, string> = {
  day: 'Trending today',
  week: 'Trending this week',
  month: 'Trending this month',
}

/** What the community made: trending clips, fragmovies, the newest videos and the creators behind them. */
export function CommunitySections() {
  const [period, setPeriod] = useState<TrendingPeriod>('week')
  const { data } = useCommunity(period)
  const viewer = useViewer()
  const phone = usePhone()
  const now = useNow()
  useHashScroll(Boolean(data))

  const open = (clips: readonly Clip[], index: number) => {
    viewer.open(
      clips.map((clip) => clipItem(clip, now)),
      index,
    )
  }

  const trending = data?.trending ?? []
  const [top, ...rest] = data?.fragmovies ?? []
  const fresh = data?.fresh ?? []
  const creators = data?.creators ?? []

  return (
    <div className={styles.sections}>
      <Section
        id="clips"
        title={TRENDING_TITLE[period]}
        aside={<Chips label="Time range" options={PERIODS} value={period} onChange={setPeriod} scroll={phone} />}
      >
        <div className={styles.trending}>
          {trending.map((clip, index) => (
            <ClipCard key={clip.id} clip={clip} rank={index + 1} line={clipLine(clip)} onOpen={() => open(trending, index)} />
          ))}
        </div>
      </Section>

      <Section id="fragmovies" title="Fragmovies">
        <div className={styles.fragmovies}>
          {top && (
            <button
              type="button"
              className={styles.feature}
              onClick={() => open(data?.fragmovies ?? [], 0)}
              aria-label={`Watch ${top.title} by ${top.creator.name}, ${clipLine(top)}, ${duration(top.durationSec)}`}
            >
              <Frame ratio="16 / 9" radius="var(--r-row)">
                <Picture picture={top.picture} alt="" />
                <Pill numeric className={styles.featureDuration}>
                  {duration(top.durationSec)}
                </Pill>
                <LowerThird
                  name={top.creator.name}
                  avatar={top.creator.avatar}
                  title={top.title}
                  meta={clipLine(top)}
                  size={phone ? 'md' : 'lg'}
                  animate={false}
                  className={styles.band}
                />
              </Frame>
            </button>
          )}
          <ol className={styles.ranked}>
            {rest.map((clip, index) => (
              <li key={clip.id}>
                <button
                  type="button"
                  className={styles.row}
                  onClick={() => open(data?.fragmovies ?? [], index + 1)}
                  aria-label={`Watch ${clip.title} by ${clip.creator.name}, ${compact(clip.views)} views, ${duration(clip.durationSec)}`}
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
                  <span>
                    <span className={styles.rowTitle}>{clip.title}</span>
                    <span className={styles.rowMeta}>
                      {clip.creator.name} · {compact(clip.views)} views
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section id="fresh" title="Fresh from demos">
        <div className={styles.fresh}>
          {fresh.map((clip, index) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              shape="wide"
              isNew={now - Date.parse(clip.postedAt) < NEW_FOR_MS}
              line={`${clip.creator.name} · ${compact(clip.views)} views · ${ago(clip.postedAt, now)}`}
              onOpen={() => open(fresh, index)}
            />
          ))}
        </div>
      </Section>

      <Section id="creators" title="Creators">
        <ul className={styles.creators}>
          {creators.map((creator) => (
            <CreatorCard key={creator.id} creator={creator} />
          ))}
        </ul>
      </Section>
    </div>
  )
}

function CreatorCard({ creator }: { creator: Creator }) {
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
        <div>
          <p className={styles.creatorName}>{creator.name}</p>
          <p className={`${styles.creatorMeta} num`}>{compact(creator.followers)} followers</p>
        </div>
        <FollowButton creator={creator} />
      </div>
    </li>
  )
}
