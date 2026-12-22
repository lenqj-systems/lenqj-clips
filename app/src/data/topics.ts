import type { Topic } from './adapter'

/** Who wants to hear when something changes. Every adapter tells its screens through one of these. */
export class Topics {
  readonly #listeners = new Map<Topic, Set<() => void>>()

  subscribe(topic: Topic, listener: () => void): () => void {
    const listeners = this.#listeners.get(topic) ?? new Set()
    listeners.add(listener)
    this.#listeners.set(topic, listeners)
    return () => {
      listeners.delete(listener)
    }
  }

  emit(...topics: readonly Topic[]): void {
    // Each screen loads once, even when several of its topics changed together.
    const told = new Set<() => void>()
    for (const topic of topics) this.#listeners.get(topic)?.forEach((listener) => told.add(listener))
    told.forEach((listener) => listener())
  }
}
