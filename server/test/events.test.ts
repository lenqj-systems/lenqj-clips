import { describe, expect, it } from 'vitest'
import { Hub } from '../src/events/hub.ts'
import { demoFile, FROSTBYTE, startServer, ZYR0 } from './server.ts'

/** Reads an event stream until something shows up in it. */
async function until(response: Response, text: string): Promise<string> {
  const reader = response.body?.getReader()
  let seen = ''
  while (reader && !seen.includes(text)) {
    const { value, done } = await reader.read()
    if (done) break
    seen += new TextDecoder().decode(value)
  }
  await reader?.cancel()
  return seen
}

describe('live updates', () => {
  it('tell a player’s page what to load again, and nobody else’s', async () => {
    const server = startServer()
    const browser = server.browser()
    await browser.signIn(FROSTBYTE, 'frostbyte')
    const stream = await browser.send('GET', '/api/events')
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    expect(stream.headers.get('cache-control')).toMatch(/no-/)

    const heard: string[] = []
    server.services.hub.listen((await server.services.players.bySteamId(FROSTBYTE))?.id ?? '', (topics) => heard.push(...topics))
    const other = server.browser()
    await other.signIn(ZYR0, 'zyr0')
    await other.upload(demoFile())
    expect(heard).toEqual([])
    await browser.upload(demoFile())
    expect(new Set(heard)).toEqual(new Set(['demos']))
    expect(await until(stream, 'demos')).toContain('data: ["demos"]')
  })

  it('go on for a page that was opened while another one was closing', () => {
    const hub = new Hub()
    const heard: string[] = []
    const close = hub.listen('frostbyte', () => undefined)
    close()
    hub.listen('frostbyte', (topics) => heard.push(...topics))
    close()
    hub.tell('frostbyte', 'demos')
    expect(heard).toEqual(['demos'])
  })
})
