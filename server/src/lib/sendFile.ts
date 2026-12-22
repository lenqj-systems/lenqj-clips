import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import type { Context } from 'hono'
import { notFound } from './refusal.ts'

export interface FileAnswer {
  path: string
  type: string
  /** The Cache-Control header. */
  cache: string
  /** Saved under this name instead of being shown. */
  downloadAs?: string | undefined
}

/** A file, whole or only the part the request asks for: a viewer can jump inside a video, a download can resume. */
export async function sendFile(c: Context, file: FileAnswer): Promise<Response> {
  const info = await stat(file.path).catch(() => undefined)
  if (!info?.isFile()) throw notFound()
  const size = info.size
  const etag = `"${size.toString(36)}-${Math.trunc(info.mtimeMs).toString(36)}"`
  const headers = new Headers({
    'content-type': file.type,
    'cache-control': file.cache,
    'accept-ranges': 'bytes',
    etag,
  })
  if (file.downloadAs) headers.set('content-disposition', `attachment; filename="${file.downloadAs}"`)
  if (matches(c.req.header('if-none-match'), etag)) return new Response(null, { status: 304, headers })

  const range = rangeOf(c, size, etag)
  if (range === 'outside') {
    headers.set('content-range', `bytes */${size}`)
    return new Response(null, { status: 416, headers })
  }
  const { start, end } = range ?? { start: 0, end: size - 1 }
  headers.set('content-length', String(end - start + 1))
  if (range) headers.set('content-range', `bytes ${start}-${end}/${size}`)
  const empty = c.req.method === 'HEAD' || size === 0
  // Node's and the DOM's stream types describe the same object.
  const content = empty ? null : (Readable.toWeb(createReadStream(file.path, { start, end })) as unknown as ReadableStream<Uint8Array>)
  return new Response(content, { status: range ? 206 : 200, headers })
}

function matches(asked: string | undefined, etag: string): boolean {
  return asked === '*' || (asked ?? '').split(',').some((one) => one.trim().replace(/^W\//, '') === etag)
}

/** The one part asked for, if any. Several parts at once are answered with the whole file, as the standard allows. */
function rangeOf(c: Context, size: number, etag: string): { start: number; end: number } | 'outside' | undefined {
  const asked = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? '')
  const ifRange = c.req.header('if-range')
  if (!asked || (ifRange !== undefined && ifRange !== etag)) return undefined
  const [, from = '', to = ''] = asked
  if (!from && !to) return undefined
  // "-500" is the last 500 bytes.
  const start = from ? Number(from) : Math.max(0, size - Number(to))
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  return start > end || start >= size ? 'outside' : { start, end }
}
