import { useId } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { count, followers, views } from '../../../domain/format'
import type { Person } from '../../../domain/social'
import { DidNotLoad } from '../../../parts/DidNotLoad'
import { Button } from '../../../ui/Button'
import { CardGrid } from '../../../ui/CardGrid'
import { ClipCard } from '../../../ui/ClipCard'
import { Avatar } from '../../../ui/Picture'
import { useSearch } from '../useSocial'
import styles from './SearchResults.module.css'
import { useOpenClips } from './useOpenClips'

/** What the search found: the people first, then the clips. */
export function SearchResults({ query, onClear }: { query: string; onClear: () => void }) {
  const headingId = useId()
  const { data, error, retry } = useSearch(query)
  const { session } = useSessionState()
  const open = useOpenClips()
  if (!data) return error === undefined ? null : <DidNotLoad what="The results" retry={retry} />

  const { people, clips } = data
  const total = people.length + clips.length
  return (
    <section aria-labelledby={headingId} className={styles.results}>
      <h2 id={headingId} className="t-title-sm" aria-live="polite">
        {total > 0 ? count(total, 'result') : `Nothing matches “${query}”.`}
      </h2>
      {people.length > 0 && (
        <ul className={styles.people}>
          {people.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
      )}
      {clips.length > 0 && (
        <CardGrid columns={4} narrow={2} phone={1}>
          {clips.map((clip, index) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              shape="wide"
              own={clip.creator.id === session?.player.id}
              facts={[clip.creator.name, views(clip.views)]}
              onOpen={() => open(clips, index)}
            />
          ))}
        </CardGrid>
      )}
      {total === 0 && (
        <Button className={styles.clear} onClick={onClear}>
          Clear the search
        </Button>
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
