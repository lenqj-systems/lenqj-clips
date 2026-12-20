import { useUpload } from '../../app/upload'
import { demoNoun, games } from '../../config/games'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import styles from './PlaysPage.module.css'

/** Where demos go in. Files dropped anywhere on the page land here too. */
export function DropZone({ dragging }: { dragging: boolean }) {
  const upload = useUpload()
  const [only] = games.list()
  const hint = games.size === 1 ? only?.demoFiles.hint : undefined

  return (
    <div className={cx(styles.drop, dragging && styles.dragging)}>
      <span aria-hidden="true" className={styles.dropIcon}>
        <Icon name="upload" size={20} />
      </span>
      <div className={styles.dropText}>
        <p className={styles.dropTitle}>{dragging ? 'Let go to upload' : `Drop a ${demoNoun()} here`}</p>
        {hint && <p className={styles.dropHint}>{hint}</p>}
      </div>
      <Button onClick={upload.pick}>Choose a file</Button>
    </div>
  )
}
