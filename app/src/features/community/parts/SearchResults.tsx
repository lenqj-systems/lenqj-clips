import { useId } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { ago, compact, count } from '../../../domain/format'
import type { Person } from '../../../domain/social'
import { Button } from '../../../ui/Button'
import { ClipCard } from '../../../ui/ClipCard'
import { Avatar } from '../../../ui/Picture'
import { useNow } from '../../../ui/useNow'
import { useSearch } from '../useSocial'
import { followers } from '../words'
import styles from './SearchResults.module.css'
import { useOpenClips } from './useOpenClips'

/** What the search found: the people first, then the clips. */
export function SearchResults({ query, onClear }: { query: string; onClear: () => void }) {
  const headingId = useId()
  const { data } = useSearch(query)
  const { session } = useSessionState()
  const open = useOpenClips()
  const now = useNow()
  if (!data) return null

  const { people, clips } = data
  const total = people.length + clips.length
  return (
    <section aria-labelledby={headingId} className={styles.results}>
      <h2 id={headingId} className="t-title-sm" aria-live="polite">
        {count(total, 'result')}
      </h2>
      {people.length > 0 && (
        <ul className={styles.people}>
          {people.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
      )}
      {clips.length > 0 && (
        <div className={styles.clips}>
          {clips.map((clip, index) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              shape="wide"
              own={clip.creator.id === session?.player.id}
              line={`${clip.creator.name} · ${compact(clip.views)} views · ${ago(clip.postedAt, now)}`}
              onOpen={() => open(clips, index)}
            />
          ))}
        </div>
      )}
      {total === 0 && (
        <div className={styles.none}>
          <p>Nothing matches “{query}”.</p>
          <Button onClick={onClear}>Clear the search</Button>
        </div>
      )}
    </section>
  )
}

function PersonRow({ person }: { person: Person }) {
  const to = pathTo('creator', { creatorId: person.id })
  if (!to) return null
  return (
    <li>
      <Link to={to} className={styles.person}>
        <Avatar name={person.name} picture={person.avatar} size={44} />
        <span className={styles.personText}>
          <span className={styles.personName}>{person.name}</span>
          <span className={`${styles.personMeta} num`}>{followers(person.followers)}</span>
        </span>
      </Link>
    </li>
  )
}
