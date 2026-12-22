import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const root = path.resolve(import.meta.dirname, '..')
const folder = mkdtempSync(path.join(tmpdir(), 'lenqj-start-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))

/** Starts the real program, the way "npm start" does, and collects what it says. */
function start(env: Record<string, string>) {
  const child = spawn(process.execPath, ['src/main.ts'], { cwd: root, env: { PATH: process.env.PATH, ...env } })
  let said = ''
  child.stdout.on('data', (text: Buffer) => (said += text.toString()))
  child.stderr.on('data', (text: Buffer) => (said += text.toString()))
  const ended = new Promise<number | null>((done) => child.on('exit', done))
  return { child, ended, said: () => said }
}

describe('the program', () => {
  it('starts, answers, and stops when asked', async () => {
    const { child, ended, said } = start({ PORT: '0', DATA_DIR: folder, SITE_DIR: folder, WORKER_TOKEN: 'x'.repeat(40) })
    await expect.poll(said, { timeout: 10_000 }).toMatch(/listening on 127\.0\.0\.1:\d+/)
    const port = /listening on 127\.0\.0\.1:(\d+)/.exec(said())?.[1]
    const response = await fetch(`http://127.0.0.1:${port}/api/session`)
    expect([response.status, await response.json()]).toEqual([200, null])
    child.kill('SIGTERM')
    expect(await ended).toBe(0)
    // Nothing it says gives the password away.
    expect(said()).not.toContain('xxxx')
  }, 20_000)

  it('says what is missing instead of starting without it', async () => {
    const { ended, said } = start({ DATA_DIR: folder })
    expect(await ended).toBe(1)
    expect(said()).toContain('WORKER_TOKEN is missing')
    expect(said()).not.toContain('at ')
  }, 20_000)
})
