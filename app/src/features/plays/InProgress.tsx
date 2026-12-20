import { demoNoun, games } from '../../config/games'
import { useAdapter } from '../../data/hooks'
import { clockTime, fileSize } from '../../domain/format'
import { matchTitle, sourceName } from '../../domain/library'
import type { Demo } from '../../domain/types'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { Frame, Picture } from '../../ui/Picture'
import { Progress } from '../../ui/Progress'
import { Section } from '../../ui/Section'
import styles from './PlaysPage.module.css'

/** Demos on their way: uploading, being read by the server, or refused. Each row says where it is, in words. */
export function InProgress({ demos }: { demos: readonly Demo[] }) {
  return (
    <Section
      title="In progress"
      count={demos.length}
      size="small"
      aside={<p className={styles.aside}>We’ll message you when they’re ready.</p>}
    >
      <ul className={styles.rows}>
        {demos.map((demo) => (
          <DemoProgress key={demo.id} demo={demo} />
        ))}
      </ul>
    </Section>
  )
}

function DemoProgress({ demo }: { demo: Demo }) {
  const adapter = useAdapter()
  const { status, match } = demo
  const read = status.kind === 'processing' && match ? match : undefined
  const picture = read ? games.find(read.gameId)?.maps.find(read.mapId)?.pictures[0] : undefined
  const name = read ? matchTitle(read) : demo.fileName
  const meta = read
    ? `${sourceName(read.gameId, read.sourceId)} · ${clockTime(demo.addedAt)}`
    : `${fileSize(demo.sizeBytes)} · ${clockTime(demo.addedAt)}`

  return (
    <li className={styles.row}>
      <span className={styles.rowThumb}>
        {picture ? (
          <Frame ratio="16 / 9" radius="var(--r-sm)">
            <Picture picture={picture} alt="" />
          </Frame>
        ) : (
          <span className={styles.fileBox}>
            <Icon name="file" size={18} />
          </span>
        )}
      </span>
      <span className={styles.rowText}>
        <span className={styles.rowName}>{name}</span>
        <span className={cx(styles.rowMeta, 'num')}>{meta}</span>
      </span>
      <span className={styles.rowStatus}>
        {status.kind === 'uploading' && (
          <Progress label={`Uploading · ${Math.round(status.progress * 100)}%`} value={status.progress} />
        )}
        {status.kind === 'processing' && (
          <Progress label={`Finding your plays · round ${status.round} of ${status.rounds}`} value={status.round / status.rounds} />
        )}
        {status.kind === 'rejected' && (
          <span className={styles.refused}>
            <Icon name="warn" size={18} />
            This isn’t a {demoNoun()}.
          </span>
        )}
      </span>
      <span className={styles.rowAction}>
        {status.kind === 'uploading' && (
          <Button size="sm" aria-label={`Cancel ${demo.fileName}`} onClick={() => void adapter.cancelDemo(demo.id)}>
            Cancel
          </Button>
        )}
        {status.kind === 'rejected' && (
          <Button size="sm" aria-label={`Remove ${demo.fileName}`} onClick={() => void adapter.removeDemo(demo.id)}>
            Remove
          </Button>
        )}
      </span>
    </li>
  )
}
