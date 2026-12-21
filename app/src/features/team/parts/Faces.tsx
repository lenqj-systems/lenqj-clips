import type { Picture } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Avatar } from '../../../ui/Picture'
import styles from './parts.module.css'

interface FacesProps {
  people: readonly { name: string; avatar?: Picture | undefined }[]
  size?: number
  /** The player's own face gets a bone ring. */
  you?: string
  className?: string
}

/** Who is in something, as overlapping faces. Decorative: the names are said next to them. */
export function Faces({ people, size = 28, you, className }: FacesProps) {
  return (
    <span aria-hidden="true" className={cx(styles.faces, className)}>
      {people.map((person) => (
        <Avatar
          key={person.name}
          name={person.name}
          picture={person.avatar}
          size={size}
          className={cx(styles.face, person.name === you && styles.faceYou)}
        />
      ))}
    </span>
  )
}
