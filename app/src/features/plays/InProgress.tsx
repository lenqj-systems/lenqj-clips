import { offered } from '../../config/site'
import { useAdapter } from '../../data/hooks'
import { fileSize } from '../../domain/format'
import { mapPicture, matchTitle, sourceName } from '../../domain/library'
import type { Demo } from '../../domain/types'
import { WorkButtons } from '../../parts/WorkButtons'
import { WorkRow, WorkRows } from '../../ui/WorkRows'
import { demoStage } from './demoStage'

/** Demos on their way: uploading, being read by the server, or in trouble. Each row says where it is, in words. */
export function InProgress({ demos }: { demos: readonly Demo[] }) {
  return (
    <WorkRows states={demos.map((demo) => demoStage(demo.status))} meanwhile={meanwhile(demos)}>
      {demos.map((demo) => (
        <DemoProgress key={demo.id} demo={demo} />
      ))}
    </WorkRows>
  )
}

function meanwhile(demos: readonly Demo[]): string {
  if (offered('connect')) return 'We’ll message you when they’re ready'
  const uploading = demos.some((demo) => demo.status.kind === 'uploading' || demo.status.kind === 'queued')
  return uploading ? 'Keep this page open while it uploads' : 'You can close this page. Your plays will be here.'
}

function DemoProgress({ demo }: { demo: Demo }) {
  const adapter = useAdapter()
  const { match } = demo
  const stage = demoStage(demo.status)
  return (
    <WorkRow
      name={match ? matchTitle(match) : demo.fileName}
      detail={match ? sourceName(match.gameId, match.sourceId) : fileSize(demo.sizeBytes)}
      picture={match && mapPicture(match.gameId, match.mapId)}
      state={stage}
    >
      <WorkButtons
        name={demo.fileName}
        actions={stage.actions}
        act={{
          cancel: () => adapter.cancelDemo(demo.id),
          remove: () => adapter.removeDemo(demo.id),
          retry: () => adapter.retryDemo(demo.id),
        }}
      />
    </WorkRow>
  )
}
