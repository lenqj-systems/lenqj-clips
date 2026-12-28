import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { MiddlewareHandler } from 'hono'
import type { Env } from '../lib/http.ts'
import { sendFile } from '../lib/sendFile.ts'
import type { Services } from '../services.ts'

const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** Built files carry a hash of what is in them in their name, so a browser may keep them for good. */
const HASHED = 'public, max-age=31536000, immutable'
const CHECKED = 'no-cache'

/** The addresses of a video's page: /p/<id> and /clips/<id>; of a teammate's link: /claim/<code>; and of an invite to a team. */
const VIDEO_PAGE = /^\/(?:p|clips)\/([a-z0-9]+)\/?$/
const CLAIM_PAGE = /^\/claim\/([a-z0-9]+)\/?$/
const INVITE_PAGE = /^\/team\/join\/([a-z0-9]+)\/?$/

/**
 * The built site. Any address that is not a file is a page of it, so it gets index.html. A page people send each
 * other says what it shows, for the preview other sites and chats make of a link.
 */
export function site({ config, community, videos, teammates, teams }: Services): MiddlewareHandler<Env> {
  const index = path.join(config.siteDir, 'index.html')
  const at = (address: string | undefined) => (address ? new URL(address, config.publicUrl).href : undefined)

  const preview = (address: string): string => {
    const shown = community.preview(VIDEO_PAGE.exec(address)?.[1] ?? '')
    if (shown) {
      const video = at(videos.watch(shown.row).wide)
      return tags('summary_large_image', {
        'og:type': 'video.other',
        'og:url': at(address),
        'og:title': shown.title,
        'og:description': shown.line,
        'og:image': at(videos.picture(shown.row).src),
        'og:video': video,
        'og:video:type': video && 'video/mp4',
        'og:video:width': video && '1920',
        'og:video:height': video && '1080',
      })
    }
    // Meant for one person, or a few: a chat may say whose it is, a search engine may not keep it.
    const claim = CLAIM_PAGE.exec(address)?.[1]
    const invite = INVITE_PAGE.exec(address)?.[1]
    if (claim === undefined && invite === undefined) return ''
    const sent = claim === undefined ? teams.preview(invite ?? '') : teammates.preview(claim)
    const said = sent ? tags('summary', { 'og:type': 'website', 'og:url': at(address), 'og:title': sent.title, 'og:description': sent.line }) : ''
    return `<meta name="robots" content="noindex" />${said}`
  }

  return async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') return next()
    const address = decoded(c.req.path)
    const file = path.join(config.siteDir, address)
    const type = TYPES[path.extname(file).toLowerCase()]
    if (type && file !== index && file.startsWith(config.siteDir + path.sep)) {
      return sendFile(c, { path: file, type, cache: address.startsWith('/assets/') ? HASHED : CHECKED })
    }
    const html = await readFile(index, 'utf8').catch(() => undefined)
    if (html === undefined) return next()
    c.header('cache-control', CHECKED)
    return c.html(html.replace('</head>', () => `${preview(address)}</head>`))
  }
}

function tags(card: 'summary' | 'summary_large_image', values: Readonly<Record<string, string | undefined>>): string {
  const said = Object.entries({ 'og:site_name': 'LENQJ', ...values }).map(([name, value]) => (value ? `<meta property="${name}" content="${escaped(value)}" />` : ''))
  return `${said.join('')}<meta name="twitter:card" content="${card}" />`
}

function decoded(address: string): string {
  try {
    return decodeURIComponent(address)
  } catch {
    return '/'
  }
}

function escaped(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
