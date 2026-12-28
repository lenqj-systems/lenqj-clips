import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { migrate, openStore } from '../src/store/database.ts'
import { migrations } from '../src/store/migrations.ts'
import { FROSTBYTE, ZYR0 } from './server.ts'

const DAY = '2026-12-01T00:00:00.000Z'

/** A database as the server left it after its first `steps` steps, with two players in it. */
function from(steps: number) {
  const db = new Database(':memory:')
  migrate(db, migrations.slice(0, steps))
  const add = db.prepare(`INSERT INTO players (id, handle, steam_id, name, created_at) VALUES (?, ?, ?, ?, '${DAY}')`)
  add.run('a', 'frostbyte', FROSTBYTE, 'frostbyte')
  add.run('b', 'zyr0', ZYR0, 'zyr0')
  return db
}

describe('a database from before', () => {
  it('teammates knows that everyone in it has signed in', () => {
    const db = from(1)
    migrate(db, migrations)
    expect(db.prepare('SELECT joined_at FROM players').all()).toEqual([{ joined_at: DAY }, { joined_at: DAY }])
  })

  it('players’ own montages keeps every video, with its files and all that people left on it', () => {
    const db = from(2)
    const columns = (table: string) => (db.pragma(`table_info(${table})`) as { name: string; notnull: number; dflt_value: unknown }[]).filter((one) => one.notnull && one.dflt_value === null).map((one) => one.name)
    db.exec(`
      INSERT INTO matches (${columns('matches').join(', ')}) VALUES (${columns('matches')
        .map((name) => ({ id: `'m'`, player_id: `'a'`, game_id: `'cs2'`, map_id: `'inferno'`, created_at: `'${DAY}'`, played_on: `'${DAY}'` })[name] ?? `'1'`)
        .join(', ')});
      INSERT INTO videos (id, kind, match_id, player_id, key, title, duration_sec, round, kills, weight, best, ready_at, posted_at, views, rep)
        VALUES ('v', 'play', 'm', 'a', 'r12_ace', 'Ace', 21, 12, 5, 9, 1, '${DAY}', '${DAY}', 3, 1), ('w', 'montage', 'm', 'a', 'montage', 'Montage', 101, 0, 0, 0, 0, NULL, NULL, 0, 0);
      INSERT INTO video_files (video_id, part, size_bytes) VALUES ('v', 'wide', 10), ('v', 'poster', 2);
      INSERT INTO rep (video_id, player_id, given_at) VALUES ('v', 'b', '${DAY}');
      INSERT INTO comments (id, video_id, author_id, text, written_at) VALUES ('c', 'v', 'b', 'clean', '${DAY}');
      INSERT INTO video_days (video_id, day, views) VALUES ('v', '2026-12-01', 3);
      INSERT INTO viewers (video_id, day, viewer_hash) VALUES ('v', '2026-12-01', 'x');
    `)
    const before = db.prepare('SELECT * FROM videos ORDER BY id').all() as object[]
    migrate(db, migrations)
    expect(db.prepare('SELECT * FROM videos ORDER BY id').all()).toEqual(before.map((row) => ({ ...row, created_at: DAY, team_id: null })))
    const left = () => ['videos', 'video_files', 'rep', 'comments', 'video_days', 'viewers'].map((table) => (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n)
    expect(left()).toEqual([2, 2, 1, 1, 1, 1])
    // The rules are back on, and the tables still point at the new one.
    db.exec(`DELETE FROM matches WHERE id = 'm'`)
    expect(left()).toEqual([0, 0, 0, 0, 0, 0])
  })
})

describe('teams', () => {
  it('have a player once, who is in no more than one of them', () => {
    const db = from(migrations.length)
    db.exec(`INSERT INTO teams (id, name, tag, invite_code, made_at) VALUES ('t', 'Late Round', 'LTR', 'x', '${DAY}'), ('u', 'Copper', 'CPR', 'y', '${DAY}')`)
    const add = db.prepare('INSERT INTO team_members (team_id, player_id, place, invite_code, joined_at) VALUES (?, ?, ?, ?, ?)')
    add.run('t', 'a', 0, null, DAY)
    expect(() => add.run('t', 'a', 1, null, null)).toThrow('UNIQUE')
    // Another team can ask, and is where they are only once they left the first.
    add.run('u', 'a', 0, 'code', null)
    expect(() => db.exec(`UPDATE team_members SET joined_at = '${DAY}' WHERE team_id = 'u'`)).toThrow('UNIQUE')
    db.exec(`DELETE FROM teams WHERE id = 't'; UPDATE team_members SET joined_at = '${DAY}' WHERE team_id = 'u'`)
    expect(db.prepare('SELECT team_id FROM team_members').all()).toEqual([{ team_id: 'u' }])
  })
})

describe('a step of the database', () => {
  it('that leaves rows belonging to nothing is undone', () => {
    const db = openStore(':memory:')
    const bad = `
      PRAGMA defer_foreign_keys = ON;
      INSERT INTO montage_plays (montage_id, place, play_id) VALUES ('nobody', 0, 'nothing');
    `
    expect(() => migrate(db, [...migrations, bad])).toThrow('belong to nothing')
    expect([db.pragma('user_version', { simple: true }), db.prepare('SELECT count(*) AS n FROM montage_plays').get()]).toEqual([migrations.length, { n: 0 }])
  })
})
