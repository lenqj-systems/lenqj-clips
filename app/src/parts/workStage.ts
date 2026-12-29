import { count } from '../domain/format'
import type { MontageStatus } from '../domain/studio'
import type { DemoStatus } from '../domain/types'
import type { WorkState } from '../ui/WorkRows'

/** The steps where our side works on a demo: for the player's own plays, then for their team's. */
export type WorkStep = Extract<DemoStatus, { kind: 'finding' | 'cutting' | 'montage' }>

/** What waits its turn: "Next in line", "2 demos ahead". */
export function inLine(ahead: number, what: string): WorkState {
  return { line: ahead === 0 ? 'Next in line' : `${count(ahead, what)} ahead` }
}

/** What our side could not finish. */
export const BROKE: WorkState = { line: 'Something broke on our side', trouble: true }

/** What is happening and how far it is, the way `Progress` shows it. */
export interface WorkStage {
  line: string
  /** At the line's far end: "Round 14 of 19", "3 of 9". */
  figure?: string
  /** 0 to 1, or 'busy' while nobody can tell how far it is. */
  progress: number | 'busy'
}

const LINES = {
  own: { finding: 'Finding your plays', cutting: 'Cutting your plays', montage: 'Making your montage' },
  team: { finding: 'Finding your team’s plays', cutting: 'Cutting your team’s plays', montage: 'Making the team montage' },
} as const

export function workStage(step: WorkStep, whose: keyof typeof LINES): WorkStage {
  const line = LINES[whose][step.kind]
  if (step.kind === 'finding' && step.at) {
    const { round, rounds } = step.at
    return { line, figure: `Round ${round} of ${rounds}`, progress: round / rounds }
  }
  // The montage comes after the last play, so the bar is not full yet at "7 of 7".
  if (step.kind === 'cutting') return { line, figure: `${step.play} of ${step.plays}`, progress: step.play / (step.plays + 1) }
  return { line, progress: 'busy' }
}

/** A montage that is not out yet. */
export type Underway = Exclude<MontageStatus, { kind: 'ready' }>

/** How a montage on its way reads: one of the player's, or their team's. */
export function montageWork(status: Underway, whose: keyof typeof LINES): WorkState {
  switch (status.kind) {
    case 'waiting':
      return inLine(status.ahead, 'montage')
    case 'making':
      return { line: LINES[whose].montage, progress: 'busy' }
    case 'failed':
      return BROKE
  }
}
