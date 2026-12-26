/** What a signed-in player's open pages should load again. The names are the site's topics (app/src/data/adapter.ts). */
export type Topic = 'session' | 'library' | 'demos' | 'studio' | 'stats' | 'community' | 'social' | 'sharing' | 'team'

type Listener = (topics: readonly Topic[]) => void

/** Tells a player's open pages what changed. It carries no data: the page asks for what it shows. */
export class Hub {
  readonly #listeners = new Map<string, Set<Listener>>()

  listen(playerId: string, listener: Listener): () => void {
    const listeners = this.#listeners.get(playerId) ?? new Set()
    listeners.add(listener)
    this.#listeners.set(playerId, listeners)
    return () => {
      // Said twice, the second time must not take away the lines opened since.
      if (listeners.delete(listener) && listeners.size === 0) this.#listeners.delete(playerId)
    }
  }

  /** How many players have a page open. */
  get size(): number {
    return this.#listeners.size
  }

  tell(playerId: string, ...topics: Topic[]): void {
    for (const listener of this.#listeners.get(playerId) ?? []) listener(topics)
  }
}
