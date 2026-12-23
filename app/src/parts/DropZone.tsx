import { useUpload } from '../app/upload'
import { demoNoun, games } from '../config/games'
import { Button } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { usePhone } from '../ui/useMediaQuery'
import styles from './DropZone.module.css'

interface DropZoneProps {
  /** Files are being dragged over the page: see `useFileDrop`. */
  dragging: boolean
  /** Before the first demo the zone is the page's one thing to do, and big: a line on what comes of it. */
  first?: string | undefined
}

/** Where demos go in. Files dropped anywhere on the page land here too. */
export function DropZone({ dragging, first }: DropZoneProps) {
  const upload = useUpload()
  const phone = usePhone()
  const [only] = games.list()
  const hint = games.size === 1 ? only?.demoFiles.hint : undefined
  const demo = demoNoun()
  const isFirst = first !== undefined

  return (
    <div className={cx(styles.drop, isFirst && styles.first, dragging && styles.dragging)}>
      <span aria-hidden="true" className={styles.icon}>
        <Icon name="upload" size={isFirst ? 'lg' : 'md'} />
      </span>
      <div className={styles.text}>
        {isFirst ? (
          <>
            <h2 className="t-title">{dragging ? 'Let go to upload' : phone ? `Upload your first ${demo}` : `Drop your first ${demo} here`}</h2>
            <p className="soft">{first}</p>
          </>
        ) : (
          <p className={styles.title}>{dragging ? 'Let go to upload' : `Drop a ${demo} here`}</p>
        )}
        {hint && <p className={styles.hint}>{hint}</p>}
      </div>
      <Button variant={isFirst ? 'next' : undefined} onClick={upload.pick}>
        Choose a file
      </Button>
    </div>
  )
}
