import type { Clip } from '../../../domain/types'
import { ClipCard } from '../../../ui/ClipCard'
import { Section } from '../../../ui/Section'
import { usePhone } from '../../../ui/useMediaQuery'
import { VideoRow } from '../../../ui/VideoRow'
import styles from './Shelves.module.css'

interface ShelfProps {
  title: string
  clips: readonly Clip[]
  /** The signed-in player's own: their keyline on every card. */
  own: boolean
  /** Under each card on a computer: "61.2K +rep · Nuke". */
  line: (clip: Clip) => string
  /** Under each on a phone, where less fits: "61.2K +rep". */
  phoneLine: (clip: Clip) => string
  onOpen: (index: number) => void
}

/**
 * A public page's short clips: six tall cards across, three on a phone. The page is the person's, so the
 * cards leave their name off the picture.
 */
export function TallShelf({ title, clips, own, line, phoneLine, onOpen }: ShelfProps) {
  const phone = usePhone()
  if (!clips.length) return null
  return (
    <Section title={title}>
      <div className={styles.tall}>
        {clips.map((clip, index) => (
          <ClipCard
            key={clip.id}
            clip={clip}
            own={own}
            byline={false}
            titleLines={phone ? 2 : undefined}
            line={phone ? phoneLine(clip) : line(clip)}
            onOpen={() => onOpen(index)}
          />
        ))}
      </div>
    </Section>
  )
}

/** A public page's longer videos: wide cards on a computer, rows on a phone. */
export function WideShelf({ title, clips, own, line, phoneLine, onOpen }: ShelfProps) {
  const phone = usePhone()
  if (!clips.length) return null
  return (
    <Section title={title}>
      {phone ? (
        <ol className={styles.rows}>
          {clips.map((clip, index) => (
            <li key={clip.id}>
              <VideoRow
                title={clip.title}
                by={clip.creator.name}
                meta={phoneLine(clip)}
                picture={clip.picture}
                durationSec={clip.durationSec}
                own={own}
                onOpen={() => onOpen(index)}
              />
            </li>
          ))}
        </ol>
      ) : (
        <div className={styles.wide}>
          {clips.map((clip, index) => (
            <ClipCard key={clip.id} clip={clip} shape="wide" own={own} line={line(clip)} onOpen={() => onOpen(index)} />
          ))}
        </div>
      )}
    </Section>
  )
}
