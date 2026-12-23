import type { Clip } from '../../../domain/types'
import { CardGrid } from '../../../ui/CardGrid'
import { ClipCard } from '../../../ui/ClipCard'
import { Section } from '../../../ui/Section'
import { usePhone } from '../../../ui/useMediaQuery'
import { VideoRow } from '../../../ui/VideoRow'
import { rowFacts } from '../../../viewer/items'
import { clipRep, viewsAndRep } from '../words'
import styles from './Shelves.module.css'

interface ShelfProps {
  title: string
  clips: readonly Clip[]
  /** The signed-in player's own: their keyline on every card. */
  own: boolean
  onOpen: (index: number) => void
}

/**
 * A public page's short clips: six tall cards across, three on a phone. The page is the person's, so the
 * cards leave their name off the picture.
 */
export function TallShelf({ title, clips, own, onOpen }: ShelfProps) {
  const phone = usePhone()
  const facts = rowFacts(clips, clipRep)
  if (!clips.length) return null
  return (
    <Section title={title} count={clips.length}>
      <CardGrid columns={6} narrow={4}>
        {clips.map((clip, index) => (
          <ClipCard
            key={clip.id}
            clip={clip}
            own={own}
            byline={false}
            titleLines={phone ? 3 : undefined}
            facts={facts(clip)}
            onOpen={() => onOpen(index)}
          />
        ))}
      </CardGrid>
    </Section>
  )
}

/** A public page's longer videos: wide cards on a computer, rows on a phone. */
export function WideShelf({ title, clips, own, onOpen }: ShelfProps) {
  const phone = usePhone()
  if (!clips.length) return null
  return (
    <Section title={title} count={clips.length}>
      {phone ? (
        <ol className={styles.rows}>
          {clips.map((clip, index) => (
            <li key={clip.id}>
              <VideoRow
                title={clip.title}
                by={clip.creator.name}
                facts={viewsAndRep(clip)}
                picture={clip.picture}
                durationSec={clip.durationSec}
                own={own}
                onOpen={() => onOpen(index)}
              />
            </li>
          ))}
        </ol>
      ) : (
        <CardGrid columns={3} narrow={2}>
          {clips.map((clip, index) => (
            <ClipCard key={clip.id} clip={clip} shape="wide" own={own} facts={viewsAndRep(clip)} onOpen={() => onOpen(index)} />
          ))}
        </CardGrid>
      )}
    </Section>
  )
}
