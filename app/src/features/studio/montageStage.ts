import type { WorkAction } from '../../parts/WorkButtons'
import { montageWork, type Underway } from '../../parts/workStage'
import type { WorkState } from '../../ui/WorkRows'

const ACTIONS: Readonly<Record<Underway['kind'], readonly WorkAction[]>> = {
  waiting: ['cancel'],
  making: ['cancel'],
  failed: ['retry', 'remove'],
}

/** How its row reads, and its buttons. */
export function montageStage(status: Underway): WorkState & { actions: readonly WorkAction[] } {
  return { ...montageWork(status, 'own'), actions: ACTIONS[status.kind] }
}
