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
  db.pragma('foreign_keys = ON')
  migrate(db, migrations)
  return db
}

/** Runs the steps this file has not seen yet, each one whole or not at all. */
export function migrate(db: Store, steps: readonly string[]): void {
  const done = db.pragma('user_version', { simple: true }) as number
  if (done > steps.length) throw new Error('This database was made by a newer version of the server.')
  steps.slice(done).forEach((sql, index) => {
    db.transaction(() => {
      db.exec(sql)
      db.pragma(`user_version = ${done + index + 1}`)
    })()
  })
}
