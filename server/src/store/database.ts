import { mkdirSync } from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { migrations } from './migrations.ts'

export type Store = Database.Database

/** Opens the database file (or ':memory:' in tests) and brings it up to date. */
export function openStore(file: string): Store {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true })
  const db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  migrate(db, migrations)
  return db
}

/** Runs the steps this file has not seen yet, each one whole or not at all, and has the database keep its rules from there on. */
export function migrate(db: Store, steps: readonly string[]): void {
  const done = db.pragma('user_version', { simple: true }) as number
  if (done > steps.length) throw new Error('This database was made by a newer version of the server.')
  // A step may have to make a table anew. With the rules on, dropping the old one would delete every row that belongs to it.
  db.pragma('foreign_keys = OFF')
  steps.slice(done).forEach((sql, index) => {
    const step = done + index + 1
    db.transaction(() => {
      db.exec(sql)
      if ((db.pragma('foreign_key_check') as unknown[]).length > 0) throw new Error(`Step ${step} of the database left rows that belong to nothing.`)
      db.pragma(`user_version = ${step}`)
    })()
  })
  db.pragma('foreign_keys = ON')
}
