import { demoNoun } from '../../config/games'
import type { DemoRefusal, DemoStatus } from '../../domain/types'
import type { WorkAction } from '../../parts/WorkButtons'
import { BROKE, inLine, workStage } from '../../parts/workStage'
import type { WorkState } from '../../ui/WorkRows'

/** How a demo's row reads, and its buttons. */
export interface DemoStage extends WorkState {
  actions: readonly WorkAction[]
}

const REFUSALS: Readonly<Record<DemoRefusal, () => string>> = {
  'not-a-demo': () => `This isn’t a ${demoNoun()}`,
  'not-in-demo': () => 'You’re not in this demo',
  'already-here': () => 'You already have this match',
}

export function demoStage(status: DemoStatus): DemoStage {
  switch (status.kind) {
    case 'queued':
      return { line: 'Uploads next', actions: ['cancel'] }
    case 'uploading':
      return { line: 'Uploading', figure: percent(status.progress), progress: status.progress, actions: ['cancel'] }
    case 'stopped':
      return { line: `Upload stopped at ${percent(status.progress)}. Add the file again to carry on.`, trouble: true, actions: ['remove'] }
    case 'waiting':
      return { ...inLine(status.ahead, 'demo'), actions: ['cancel'] }
    case 'finding':
    case 'cutting':
    case 'montage':
      return { ...workStage(status, 'own'), actions: [] }
    case 'rejected':
      return { line: REFUSALS[status.reason](), trouble: true, actions: ['remove'] }
    case 'failed':
      return { ...BROKE, actions: ['retry', 'remove'] }
    case 'ready':
      return { line: 'Your plays are ready', actions: [] }
  }
}

function percent(progress: number): string {
  return `${Math.round(progress * 100)}%`
}
