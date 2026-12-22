import { offered } from '../../config/site'
import { useAdapter } from '../../data/hooks'
import { clockTime, fileSize } from '../../domain/format'
import { mapPicture, matchTitle, sourceName } from '../../domain/library'
import type { Demo } from '../../domain/types'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { useNotice } from '../../ui/notice'
import { Frame, Picture } from '../../ui/Picture'
import { Progress } from '../../ui/Progress'
import { Section } from '../../ui/Section'
import { demoStage, type DemoAction } from './demoStage'
import styles from './PlaysPage.module.css'

/** Demos on their way: uploading, being read by the server, or in trouble. Each row says where it is, in words. */
export function InProgress({ demos }: { demos: readonly Demo[] }) {
  return (
    <Section title="In progress" count={demos.length} size="small" aside={<p className={styles.aside}>{whatNext(demos)}</p>}>
      <ul className={styles.rows}>
        {demos.map((demo) => (
          <DemoProgress key={demo.id} demo={demo} />
        ))}
      </ul>
    </Section>
  )
}

/** What the player can do meanwhile. */
function whatNext(demos: readonly Demo[]): string | undefined {
  if (offered('connect')) return 'We’ll message you when they’re ready.'
  if (demos.some((demo) => demo.status.kind === 'uploading' || demo.status.kind === 'queued')) return 'Keep this page open while it uploads.'
  const onTheWay = demos.some((demo) => demoStage(demo.status).trouble !== true)
  return onTheWay ? 'You can close this page. Your plays will be here.' : undefined
}

const ACTIONS: Readonly<Record<DemoAction, { label: string; accessible: (fileName: string) => string }>> = {
  cancel: { label: 'Cancel', accessible: (fileName) => `Cancel ${fileName}` },
  remove: { label: 'Remove', accessible: (fileName) => `Remove ${fileName}` },
  retry: { label: 'Try again', accessible: (fileName) => `Try ${fileName} again` },
}

function DemoProgress({ demo }: { demo: Demo }) {
  const adapter = useAdapter()
  const notice = useNotice()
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
            onClick={() => act[action]().catch(() => notice('That didn’t work. Try again.'))}
          >
            {ACTIONS[action].label}
          </Button>
        ))}
      </span>
    </li>
  )
}
