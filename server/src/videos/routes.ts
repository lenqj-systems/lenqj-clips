import { Hono } from 'hono'
import type { Env } from '../lib/http.ts'
import { notFound } from '../lib/refusal.ts'
import { sendFile } from '../lib/sendFile.ts'
import type { Services } from '../services.ts'
import { isOfTeam, PARTS, type Part, type VideoRow } from './videos.ts'

const parts = Object.entries(PARTS).map(([part, { file, type }]) => ({ part: part as Part, file, type }))

/** /media: the videos themselves. A private one plays only for its owner, their team, and whoever uploaded the demo it is from. */
export function mediaRoutes({ videos, matches, players, teammates, teams }: Services): Hono<Env> {
  /** "frostbyte-inferno-ace-tall.mp4"; a montage its player put together goes by the name it has. */
  const saveAs = (row: VideoRow, file: string) => {
    const match = matches.behind(row)
    const what = match ? [match.map_id, row.tag || (isOfTeam(row) ? 'team-montage' : row.kind)] : [row.title]
    return [players.byId(row.player_id)?.handle, ...what, file]
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, '-')
  }

  const routes = new Hono<Env>()
  routes.on(['GET', 'HEAD'], '/:id/:file', (c) => {
    const asked = parts.find(({ file }) => file === c.req.param('file'))
    if (!asked) throw notFound()
    const id = c.req.param('id')
    const viewerId = c.get('player')?.id
    const code = c.req.query('code')
    const toKeep = c.req.query('download') !== undefined
    const row =
      videos.open(id, asked.part, viewerId) ??
      teams.shared(id, asked.part, viewerId, { toKeep, code }) ??
      (toKeep ? undefined : teammates.watchable(id, viewerId, code))
    if (!row) throw notFound()
    return sendFile(c, {
      path: videos.file(row.id, asked.part),
      type: asked.type,
      // Kept by the viewer's own browser only: once a video is private again, no cache in between still has it.
      cache: 'private, max-age=300',
      downloadAs: toKeep ? saveAs(row, asked.file) : undefined,
    })
  })
  return routes
}
