import { offered } from '../../config/site'
import { useAdapter } from '../../data/hooks'
import { clockTime, fileSize } from '../../domain/format'
import { mapPicture, matchTitle, sourceName } from '../../domain/library'
import type { Demo } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { Frame, Picture } from '../../ui/Picture'
import { Progress } from '../../ui/Progress'
import { Section } from '../../ui/Section'
import { demoStage, type DemoAction } from './demoStage'
import styles from './PlaysPage.module.css'

/** Demos on their way: uploading, being read by the server, or in trouble. Each row says where it is, in words. */
export function InProgress({ demos }: { demos: readonly Demo[] }) {
  const moving = demos.some(isMoving)
  return (
    <Section title={moving ? 'In progress' : 'Needs you'} count={demos.length} size="small" aside={<p className={styles.aside}>{whatNext(demos)}</p>}>
      <ul className={styles.rows}>
        {demos.map((demo) => (
          <DemoProgress key={demo.id} demo={demo} />
        ))}
      </ul>
    </Section>
  )
}

/** On its way without the player's help. */
function isMoving(demo: Demo): boolean {
  return demoStage(demo.status).trouble !== true
}

/** What the player can do meanwhile. */
function whatNext(demos: readonly Demo[]): string | undefined {
  if (!demos.some(isMoving)) return undefined
  if (offered('connect')) return 'We’ll message you when they’re ready.'
  const uploading = demos.some((demo) => demo.status.kind === 'uploading' || demo.status.kind === 'queued')
  return uploading ? 'Keep this page open while it uploads.' : 'You can close this page. Your plays will be here.'
}

const ACTIONS: Readonly<Record<DemoAction, { label: string; accessible: (fileName: string) => string }>> = {
  cancel: { label: 'Cancel', accessible: (fileName) => `Cancel ${fileName}` },
  remove: { label: 'Remove', accessible: (fileName) => `Remove ${fileName}` },
  retry: { label: 'Try again', accessible: (fileName) => `Try ${fileName} again` },
}

function DemoProgress({ demo }: { demo: Demo }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const { match } = demo
  const stage = demoStage(demo.status)
  const name = match ? matchTitle(match) : demo.fileName
  const what = match ? sourceName(match.gameId, match.sourceId) : fileSize(demo.sizeBytes)

  const act: Readonly<Record<DemoAction, () => Promise<void>>> = {
    cancel: () => adapter.cancelDemo(demo.id),
    remove: () => adapter.removeDemo(demo.id),
    retry: () => adapter.retryDemo(demo.id),
  }

  return (
    <li className={styles.row}>
      <span className={styles.rowThumb}>
        {match ? (
          <Frame ratio="16 / 9" radius="var(--r-sm)">
            <Picture picture={mapPicture(match.gameId, match.mapId)} alt="" />
          </Frame>
        ) : (
          <span className={styles.fileBox}>
            <Icon name="file" size={18} />
          </span>
        )}
      </span>
      <span className={styles.rowText}>
        <span className={styles.rowName}>{name}</span>
        <span className={cx(styles.rowMeta, 'num')}>
          {what} · {clockTime(demo.addedAt)}
        </span>
      </span>
      <span className={styles.rowStatus}>
        {stage.progress === undefined ? (
          <span className={cx(styles.rowLine, stage.trouble && styles.trouble)}>
            {stage.trouble && <Icon name="warn" size={18} />}
            {stage.line}
          </span>
        ) : (
          <Progress label={stage.line} value={stage.progress} />
        )}
      </span>
      <span className={styles.rowAction}>
        {stage.actions.map((action) => (
          <Button
            key={action}
            size="sm"
            aria-label={ACTIONS[action].accessible(demo.fileName)}
            onClick={() => act[action]().catch(failed('That didn’t work. Try again.'))}
          >
            {ACTIONS[action].label}
          </Button>
        ))}
      </span>
    </li>
  )
}
