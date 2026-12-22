import { demoNoun } from '../../config/games'
import { count } from '../../domain/format'
import type { DemoRefusal, DemoStatus } from '../../domain/types'

/** What the player can do about a demo on its way. */
export type DemoAction = 'cancel' | 'remove' | 'retry'

/** How a demo's row reads: what is happening, how far it is, a bar if something moves, and the buttons. */
export interface DemoStage {
  line: string
  /** At the line's far end: "64%", "Round 14 of 19". */
  figure?: string
  /** 0 to 1, or 'busy' while nobody can tell how far it is. Left out when nothing moves. */
  progress?: number | 'busy'
  /** The player has to do something about it: a warning mark stands before the line. */
  trouble?: boolean
  actions: readonly DemoAction[]
}

const REFUSALS: Readonly<Record<DemoRefusal, () => string>> = {
  'not-a-demo': () => `This isn’t a ${demoNoun()}.`,
  'not-in-demo': () => 'You’re not in this demo.',
  'already-here': () => 'You already have this match.',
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
      return { line: status.ahead === 0 ? 'Next in line' : `${count(status.ahead, 'demo')} ahead`, actions: ['cancel'] }
    case 'finding':
      return status.at
        ? {
            line: 'Finding your plays',
            figure: `Round ${status.at.round} of ${status.at.rounds}`,
            progress: status.at.round / status.at.rounds,
            actions: [],
          }
        : { line: 'Finding your plays', progress: 'busy', actions: [] }
    case 'cutting':
      // The montage comes after the last play, so the bar is not full yet at "7 of 7".
      return {
        line: 'Cutting your plays',
        figure: `${status.play} of ${status.plays}`,
        progress: status.play / (status.plays + 1),
        actions: [],
      }
    case 'montage':
      return { line: 'Making your montage', progress: 'busy', actions: [] }
    case 'rejected':
      return { line: REFUSALS[status.reason](), trouble: true, actions: ['remove'] }
    case 'failed':
      return { line: 'Something broke on our side.', trouble: true, actions: ['retry', 'remove'] }
    case 'ready':
      return { line: 'Your plays are ready', actions: [] }
  }
}

function percent(progress: number): string {
  return `${Math.round(progress * 100)}%`
}
