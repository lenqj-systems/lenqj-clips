import { Button } from '../ui/Button'
import { useFailed } from './useFailed'

/** What the player can do about something on its way. */
export type WorkAction = 'cancel' | 'remove' | 'retry'

const WORDS: Readonly<Record<WorkAction, { label: string; accessible: (name: string) => string }>> = {
  cancel: { label: 'Cancel', accessible: (name) => `Cancel ${name}` },
  remove: { label: 'Remove', accessible: (name) => `Remove ${name}` },
  retry: { label: 'Try again', accessible: (name) => `Try ${name} again` },
}

interface WorkButtonsProps<Action extends WorkAction> {
  /** What they are about, for whoever does not see the row. */
  name: string
  actions: readonly Action[]
  act: Readonly<Record<Action, () => Promise<void>>>
}

/** The buttons of a row in progress, the same words wherever something is on its way. */
export function WorkButtons<Action extends WorkAction>({ name, actions, act }: WorkButtonsProps<Action>) {
  const failed = useFailed()
  return actions.map((action) => (
    <Button
      key={action}
      size="sm"
      aria-label={WORDS[action].accessible(name)}
      onClick={() => act[action]().catch(failed('That didn’t work. Try again.'))}
    >
      {WORDS[action].label}
    </Button>
  ))
}
