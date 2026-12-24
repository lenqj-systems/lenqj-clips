import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { newSecret } from '../src/lib/ids.ts'

/**
 * Writes server/.env from .env.example, with a worker token of its own, and says what to give the engine.
 * Run again, it changes nothing and says it once more: the token is only ever shown here and in .env.
 */

const root = path.resolve(import.meta.dirname, '..')
const target = path.join(root, '.env')

if (!existsSync(target)) {
  const example = readFileSync(path.join(root, '.env.example'), 'utf8')
  writeFileSync(target, example.replace(/^WORKER_TOKEN=.*$/m, `WORKER_TOKEN=${newSecret()}`), { mode: 0o600 })
  console.log(`Wrote ${target}`)
} else {
  console.log(`Kept ${target}`)
}

const read = (name: string) => new RegExp(`^${name}=(.*)$`, 'm').exec(readFileSync(target, 'utf8'))?.[1]?.trim() ?? ''
// Windows tries "localhost" over IPv6 first, which costs the engine two seconds per request.
const server = (read('PUBLIC_URL') || 'http://localhost:8787').replace('//localhost', '//127.0.0.1')

console.log(`
On the computer that makes the videos, fill in this part of engine\\config.ini, or add it if it is missing:

[Platform]
server = ${server}
token = ${read('WORKER_TOKEN')}
`)
