/**
 * A typed list of named entries: games, maps, play kinds, output formats, destinations, features.
 * Extending the platform means registering an entry, never editing the screens that list them.
 */
export interface Entry {
  readonly id: string
}

export class Registry<T extends Entry> {
  readonly kind: string
  readonly #items = new Map<string, T>()

  constructor(kind: string, items: Iterable<T> = []) {
    this.kind = kind
    for (const item of items) this.register(item)
  }

  /** Adds an entry. Ids are unique: registering one twice is a mistake, so it throws. */
  register(item: T): this {
    if (this.#items.has(item.id)) throw new Error(`The ${this.kind} "${item.id}" is already registered.`)
    this.#items.set(item.id, item)
    return this
  }

  /** The entry with this id; throws when there is none, because the data and the config disagree. */
  get(id: string): T {
    const item = this.#items.get(id)
    if (!item) throw new Error(`There is no ${this.kind} "${id}".`)
    return item
  }

  find(id: string | undefined): T | undefined {
    return id === undefined ? undefined : this.#items.get(id)
  }

  has(id: string): boolean {
    return this.#items.has(id)
  }

  /** Every entry, in the order it was registered. */
  list(): readonly T[] {
    return [...this.#items.values()]
  }

  get size(): number {
    return this.#items.size
  }
}

export function createRegistry<T extends Entry>(kind: string, items?: Iterable<T>): Registry<T> {
  return new Registry<T>(kind, items)
}
