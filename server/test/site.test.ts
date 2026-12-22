import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { playerWithMatch, startServer } from './server.ts'

function withSite() {
  const server = startServer()
  const folder = server.config.siteDir
  mkdirSync(path.join(folder, 'assets'), { recursive: true })
  writeFileSync(path.join(folder, 'index.html'), '<html><head><title>LENQJ</title></head><body></body></html>')
  writeFileSync(path.join(folder, 'assets', 'index-abc123.js'), 'console.log(1)')
  writeFileSync(path.join(folder, 'favicon.svg'), '<svg/>')
  writeFileSync(path.join(folder, 'notes.secret'), 'no')
  return server
}

describe('the site', () => {
  it('serves its files, and its pages at every other address', async () => {
    const browser = withSite().browser()
    const asset = await browser.send('GET', '/assets/index-abc123.js')
    expect(asset.headers.get('content-type')).toContain('text/javascript')
    expect(asset.headers.get('cache-control')).toContain('immutable')
    expect((await browser.send('GET', '/favicon.svg')).headers.get('cache-control')).toBe('no-cache')
    for (const address of ['/', '/index.html', '/plays', '/frostbyte', '/clips/nothing', '/notes.secret', '/..%2F..%2Fetc%2Fpasswd', '/%E0%A4%A']) {
      const page = await browser.send('GET', address)
      expect([address, page.status, await page.text()]).toEqual([address, 200, expect.stringContaining('<title>LENQJ</title>')])
      expect(page.headers.get('cache-control')).toBe('no-cache')
    }
    // A missing file is missing, not a page: a broken script tag should show as one.
    expect((await browser.send('GET', '/assets/index-old.js')).status).toBe(404)
  })

  it('cannot be framed, and loads only from itself and Steam’s avatars', async () => {
    const page = await withSite().browser().send('GET', '/')
    const policy = page.headers.get('content-security-policy') ?? ''
    expect(policy).toContain("default-src 'self'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).toContain('img-src \'self\' data: https://*.steamstatic.com')
    expect(page.headers.get('x-content-type-options')).toBe('nosniff')
    expect(page.headers.get('strict-transport-security')).toBeNull()
  })

  it('says what a public video is in the preview of its link, and nothing about a private one', async () => {
    const server = withSite()
    const { browser, match } = await playerWithMatch(server, undefined, 'frost"><script>')
    const ace = match.playIds[1] ?? ''
    const visitor = server.browser()
    const page = async (address: string) => (await visitor.send('GET', address)).text()
    expect(await page(`/p/${ace}`)).not.toContain('og:')
    await browser.send('PUT', `/api/videos/${ace}/post`, { on: true })
    for (const address of [`/p/${ace}`, `/clips/${ace}`]) {
      const html = await page(address)
      expect(html).toContain('<meta property="og:title" content="Ace with the AK-47" />')
      expect(html).toContain(`<meta property="og:image" content="http://localhost:8787/media/${ace}/poster.jpg" />`)
      expect(html).toContain('content="frost&quot;&gt;&lt;script&gt; · Inferno, round 12 · AK-47 · 5 kills"')
      expect(html).not.toContain('<script>')
    }
  })

  it('is optional', async () => {
    const response = await startServer().browser().send('GET', '/')
    expect(response.status).toBe(404)
  })
})
