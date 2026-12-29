import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { serve } from '@hono/node-server'
import { afterEach, describe, expect, it } from 'vitest'
import type { Upload } from '../src/demos/demos.ts'
import { FROSTBYTE, startServer, type TestServer } from './server.ts'

/** The same server over real connections: parts of files, broken lines, open event streams. */

const open: ReturnType<typeof serve>[] = []

afterEach(async () => {
  for (const server of open.splice(0)) await new Promise((done) => server.close(done))
})

async function listening(server: TestServer): Promise<string> {
  const running = serve({ fetch: server.app.fetch, hostname: '127.0.0.1', port: 0 })
  open.push(running)
  if (!running.listening) await new Promise((ready) => running.once('listening', ready))
  return `http://127.0.0.1:${(running.address() as AddressInfo).port}`
}

async function withPlayer() {
  const server = startServer()
  const base = await listening(server)
  const browser = server.browser()
  await browser.signIn(FROSTBYTE, 'frostbyte')
  const headers = { cookie: [...browser.cookies].map(([name, value]) => `${name}=${value}`).join('; '), origin: server.config.publicUrl.origin }
  const begin = async (sizeBytes: number) => {
    const response = await fetch(`${base}/api/demos`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ fileName: 'big.dem', sizeBytes }) })
    return (await response.json()) as Upload
  }
  return { server, base, headers, begin }
}

const demo = (size: number) => Buffer.concat([Buffer.from('PBDEMS2\0'), randomBytes(size - 8)])

describe('over a real connection', () => {
  it('takes a big demo in parts, byte for byte', async () => {
    const { server, base, headers, begin } = await withPlayer()
    const file = demo(20_000_000)
    const { demo: added } = await begin(file.length)
    let received = 0
    while (received < file.length) {
      const part = file.subarray(received, received + 8_000_000)
      const response = await fetch(`${base}/api/demos/${added.id}/file?offset=${received}`, { method: 'PUT', headers, body: new Uint8Array(part) })
      expect(response.status).toBe(200)
      received = ((await response.json()) as Upload).received
    }
    expect(readFileSync(path.join(server.dataDir, 'demos', added.id)).equals(file)).toBe(true)
  })

  it('keeps what came before the line broke', async () => {
    const { base, headers, begin } = await withPlayer()
    const file = demo(4_000_000)
    const { demo: added } = await begin(file.length)
    await new Promise<void>((broken) => {
      const request = http.request(`${base}/api/demos/${added.id}/file?offset=0`, { method: 'PUT', headers: { ...headers, 'content-length': file.length } })
      request.on('error', () => broken())
      request.on('close', () => broken())
      request.write(file.subarray(0, 1_500_000), () => setTimeout(() => request.destroy(), 50))
    })
    await expect.poll(async () => (await begin(file.length)).received).toBeGreaterThan(0)
    const { received, demo: same } = await begin(file.length)
    expect(same.id).toBe(added.id)
    expect(received).toBeLessThanOrEqual(1_500_000)

    const send = (from: number) => fetch(`${base}/api/demos/${added.id}/file?offset=${from}`, { method: 'PUT', headers, body: new Uint8Array(file.subarray(from)) })
    let rest = await send(received)
    // The last of what came may still have been on its way to the disk: the server says where to go on from, and the site does.
    while (rest.status === 409) rest = await send(((await rest.json()) as { error: { received: number } }).error.received)
    expect(((await rest.json()) as Upload).demo.status.kind).toBe('waiting')
  })

  it('answers a wrong request before the whole file has gone up', async () => {
    const { base, headers, begin } = await withPlayer()
    const { demo: added } = await begin(1000)
    const response = await fetch(`${base}/api/demos/${added.id}/file?offset=500`, { method: 'PUT', headers, body: new Uint8Array(500) })
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'wrong-offset', received: 0 } })
  })

  it('pushes changes down an open line, and forgets the line when the page closes', async () => {
    const { server, base, headers, begin } = await withPlayer()
    const leaving = new AbortController()
    const stream = await fetch(`${base}/api/events`, { headers, signal: leaving.signal })
    expect(stream.headers.get('content-encoding')).toBeNull()
    const reader = stream.body?.getReader()
    const heard = async () => new TextDecoder().decode((await reader?.read())?.value)
    expect(await heard()).toContain('still here')
    await begin(1000)
    expect(await heard()).toContain('data: ["demos"]')

    leaving.abort()
    await expect.poll(() => server.services.hub.size).toBe(0)
  })
})
