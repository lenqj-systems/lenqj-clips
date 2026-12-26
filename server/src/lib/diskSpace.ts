import { statfs } from 'node:fs/promises'
import type { Config } from '../config.ts'
import { Refusal } from './refusal.ts'

/** Refuses what would leave less room on the disk than the settings keep free. */
export async function checkSpace({ dataDir, minFreeBytes }: Pick<Config, 'dataDir' | 'minFreeBytes'>, neededBytes: number): Promise<void> {
  const disk = await statfs(dataDir)
  if (disk.bavail * disk.bsize - neededBytes < minFreeBytes) throw new Refusal(507, 'full')
}
