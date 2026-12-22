import { Hono } from 'hono'
import type { Env } from '../lib/http.ts'
import { notFound } from '../lib/refusal.ts'
import { sendFile } from '../lib/sendFile.ts'
import type { Services } from '../services.ts'
import { PARTS, type Part, type VideoRow } from './videos.ts'

const parts = Object.entries(PARTS).map(([part, { file, type }]) => ({ part: part as Part, file, type }))

/** /media: the videos themselves. A private one plays only for its owner. */
export function mediaRoutes({ videos, matches, players }: Services): Hono<Env> {
  /** "frostbyte-inferno-ace-tall.mp4" */
  const saveAs = (row: VideoRow, file: string) =>
    [players.byId(row.player_id)?.handle, matches.byId(row.match_id)?.map_id, row.tag || row.kind, file]
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')

  const routes = new Hono<Env>()
  routes.on(['GET', 'HEAD'], '/:id/:file', (c) => {
    const asked = parts.find(({ file }) => file === c.req.param('file'))
    const row = videos.watchable(c.req.param('id'), c.get('player')?.id)
    if (!asked || !row) throw notFound()
    return sendFile(c, {
      path: videos.file(row.id, asked.part),
      type: asked.type,
      // Kept by the viewer's own browser only: once a video is private again, no cache in between still has it.
      cache: 'private, max-age=300',
      downloadAs: c.req.query('download') === undefined ? undefined : saveAs(row, asked.file),
    })
  })
  return routes
}
