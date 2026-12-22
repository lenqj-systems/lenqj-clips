import { describe, expect, it } from 'vitest'
import type { WireLibrary } from '../src/contract.ts'
import { playerWithMatch, startServer, ZYR0 } from './server.ts'

async function withVideo() {
  const server = startServer()
  const { browser: owner, match } = await playerWithMatch(server)
  const id = match.playIds[1] ?? ''
  const { plays } = await owner.get<WireLibrary>('/api/library')
  const address = plays[id]?.video?.wide ?? ''
  return { server, owner, id, address, visitor: server.browser() }
}

describe('a video’s files', () => {
  it('play for their owner only, until the video is posted', async () => {
    const { server, owner, visitor, id, address } = await withVideo()
    const other = server.browser()
    await other.signIn(ZYR0, 'zyr0')
    expect(address).toBe(`/media/${id}/wide.mp4`)
    const seen = async () => Promise.all([owner, other, visitor].map(async (who) => (await who.send('GET', address)).status))
    expect(await seen()).toEqual([200, 404, 404])
    await owner.send('PUT', `/api/videos/${id}/post`, { on: true })
    expect(await seen()).toEqual([200, 200, 200])
    await owner.send('PUT', `/api/videos/${id}/post`, { on: false })
    expect(await seen()).toEqual([200, 404, 404])
  })

  it('come whole, in part, or not at all when nothing changed', async () => {
    const { owner, address } = await withVideo()
    const whole = await owner.send('GET', address)
    expect(whole.headers.get('content-type')).toBe('video/mp4')
    expect(whole.headers.get('accept-ranges')).toBe('bytes')
    expect(whole.headers.get('cache-control')).toMatch(/^private/)
    expect(await whole.text()).toBe('r12_ace wide')

    const some = async (range: string) => {
      const response = await owner.send('GET', address, undefined, { range })
      return [response.status, response.headers.get('content-range'), await response.text()]
    }
    expect(await some('bytes=4-6')).toEqual([206, 'bytes 4-6/12', 'ace'])
    expect(await some('bytes=8-')).toEqual([206, 'bytes 8-11/12', 'wide'])
    expect(await some('bytes=-4')).toEqual([206, 'bytes 8-11/12', 'wide'])
    expect(await some('bytes=0-999')).toEqual([206, 'bytes 0-11/12', 'r12_ace wide'])
    expect(await some('bytes=12-')).toEqual([416, 'bytes */12', ''])

    const etag = whole.headers.get('etag') ?? ''
    expect((await owner.send('GET', address, undefined, { 'if-none-match': etag })).status).toBe(304)
    const head = await owner.send('HEAD', address)
    expect([head.status, head.headers.get('content-length'), await head.text()]).toEqual([200, '12', ''])
  })

  it('are saved under a name that says what they are', async () => {
    const { owner, id } = await withVideo()
    const saved = await owner.send('GET', `/media/${id}/tall.mp4?download`)
    expect(saved.headers.get('content-disposition')).toBe('attachment; filename="frostbyte-inferno-ace-tall.mp4"')
  })

  it('are all there is to get', async () => {
    const { owner, id } = await withVideo()
    for (const file of ['secret.txt', '..%2F..%2Flenqj.db', 'wide.mp4%00']) expect((await owner.send('GET', `/media/${id}/${file}`)).status, file).toBe(404)
    expect((await owner.send('GET', '/media/nothing/wide.mp4')).status).toBe(404)
  })
})
