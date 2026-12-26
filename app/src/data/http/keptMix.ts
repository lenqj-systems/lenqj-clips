import type { Mix } from '../../domain/studio'

const EMPTY: Mix = { playIds: [], music: '', title: '' }
const keyFor = (playerId: string) => `lenqj.montage.${playerId}`

/**
 * The montage a player is putting together. It stays in this browser until it is made: the server hears
 * of a montage once there is one to make. Without storage it lasts as long as the page.
 */
export class KeptMix {
  readonly #here = new Map<string, Mix>()

  read(playerId: string): Mix {
    try {
      return parse(window.localStorage.getItem(keyFor(playerId)))
    } catch {
      return this.#here.get(playerId) ?? EMPTY
    }
  }

  write(playerId: string, mix: Mix): void {
    this.#here.set(playerId, mix)
    try {
      window.localStorage.setItem(keyFor(playerId), JSON.stringify(mix))
    } catch {
      // It is still here until the page closes.
    }
  }
}

/** What was kept, as far as it still makes sense: an older site or another hand may have written it. */
function parse(text: string | null): Mix {
  let kept: unknown
  try {
    kept = JSON.parse(text ?? 'null')
  } catch {
    return EMPTY
  }
  if (typeof kept !== 'object' || kept === null) return EMPTY
  const { playIds, title } = kept as Partial<Record<keyof Mix, unknown>>
  return {
    playIds: Array.isArray(playIds) ? playIds.filter((id) => typeof id === 'string') : [],
    music: '',
    title: typeof title === 'string' ? title : '',
  }
}
