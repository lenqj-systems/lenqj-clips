import type { Transform } from 'node:stream'
import { createGunzip, createInflateRaw, createZstdDecompress } from 'node:zlib'
import type { GameRules } from '../games/index.ts'

/** How much of an upload is needed to tell what it is, and how much of what is inside. */
export const HEAD_BYTES = 512 * 1024
const ENOUGH = 16

const GZIP = Buffer.from([0x1f, 0x8b])
const ZSTD = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])
const BZIP2 = Buffer.from('BZh')
const ZIP = Buffer.from('PK\x03\x04')

export type Verdict = 'demo' | 'not-a-demo' | 'unknown'

/**
 * Looks at the first bytes of an upload, so a wrong file is refused in a second and not after a long
 * upload. 'unknown' is a file only the engine can open: it has the last word.
 */
export async function sniff(fileName: string, head: Buffer, game: GameRules): Promise<Verdict> {
  const name = fileName.toLowerCase()
  const starts = (magic: Buffer) => head.subarray(0, magic.length).equals(magic)
  const judge = (inside: Buffer): Verdict => (game.isDemo(inside) ? 'demo' : 'not-a-demo')

  if (name.endsWith('.gz')) return starts(GZIP) ? judge(await firstBytes(createGunzip(), head)) : 'not-a-demo'
  if (name.endsWith('.zst')) return starts(ZSTD) ? judge(await firstBytes(createZstdDecompress(), head)) : 'not-a-demo'
  if (name.endsWith('.bz2')) return starts(BZIP2) ? 'unknown' : 'not-a-demo'
  if (name.endsWith('.zip')) return starts(ZIP) ? sniffZip(head, judge) : 'not-a-demo'
  return judge(head)
}

/** The first file in the archive, when it is the demo; anything else is left to the engine. */
async function sniffZip(head: Buffer, judge: (inside: Buffer) => Verdict): Promise<Verdict> {
  if (head.length < 30) return 'unknown'
  const method = head.readUInt16LE(8)
  const nameEnd = 30 + head.readUInt16LE(26)
  const start = nameEnd + head.readUInt16LE(28)
  if (!head.toString('utf8', 30, nameEnd).toLowerCase().endsWith('.dem') || head.length < start + ENOUGH) return 'unknown'
  const packed = head.subarray(start)
  if (method === 0) return judge(packed)
  if (method === 8) return judge(await firstBytes(createInflateRaw(), packed))
  return 'unknown'
}

/** Unpacks only as much as it takes to see the start: the input is cut short, so it always ends in an error. */
function firstBytes(unpack: Transform, packed: Buffer): Promise<Buffer> {
  return new Promise((resolve) => {
    let out = Buffer.alloc(0)
    const finish = () => {
      unpack.destroy()
      resolve(out)
    }
    unpack.on('data', (chunk: Buffer) => {
      out = Buffer.concat([out, chunk])
      if (out.length >= ENOUGH) finish()
    })
    unpack.on('end', finish)
    unpack.on('error', finish)
    unpack.end(packed)
  })
}
