import type { MontageStatus } from '../../domain/studio'
import type { WorkAction } from '../../parts/WorkButtons'
import { BROKE, inLine, MONTAGE_MAKING } from '../../parts/workStage'
import type { WorkState } from '../../ui/WorkRows'

/** A montage that is not out yet. */
export type Underway = Exclude<MontageStatus, { kind: 'ready' }>

/** How its row reads, and its buttons. */
export function montageStage(status: Underway): WorkState & { actions: readonly WorkAction[] } {
  switch (status.kind) {
    case 'waiting':
      return { ...inLine(status.ahead, 'montage'), actions: ['cancel'] }
    case 'making':
      return { line: MONTAGE_MAKING, progress: 'busy', actions: ['cancel'] }
    case 'failed':
      return { ...BROKE, actions: ['retry', 'remove'] }
  }
}
