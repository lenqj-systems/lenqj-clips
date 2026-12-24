import type { DemoStatus } from '../domain/types'

/** The steps where our side works on a demo: for the player's own plays, then for their team's. */
export type WorkStep = Extract<DemoStatus, { kind: 'finding' | 'cutting' | 'montage' }>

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
