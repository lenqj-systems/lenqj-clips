import path from 'node:path'

const MB = 1_000_000
const GB = 1000 * MB

/** The server's settings, read once at the start from the environment (server/.env, see .env.example). */
export interface Config {
  /** The address people open. Links, the sign-in cookie, the way back from Steam and the videos follow it. */
  publicUrl: URL
  host: string
  port: number
  /** Where the database, the uploaded demos and the videos live. */
  dataDir: string
  /** The built site (app/dist-live). Left out, only the API answers. */
  siteDir: string
  /** The password the highlights engine signs its requests with. */
  workerToken: string
  /** Steam Web API key, for names and avatars. Without one they come from the public profile page. */
  steamApiKey: string | undefined
  maxDemoBytes: number
  /** How many demos one player can have on the way at once. */
  demosAtOnce: number
  /** How many montages of their own one player can have in the making at once. */
  montagesAtOnce: number
  /** Uploads are refused when they would leave less free disk than this. */
  minFreeBytes: number
  /** Cut the plays of the player's teammates as well, once the player's own are out. */
  teamPlays: boolean
  /** Set behind a reverse proxy: the visitor's address then comes from X-Forwarded-For. */
  trustProxy: boolean
}

export class ConfigError extends Error {}

type Environment = Readonly<Record<string, string | undefined>>

export function readConfig(env: Environment, root: string): Config {
  const text = (name: string) => env[name]?.trim() || undefined
  const number = (name: string, fallback: number, min: number) => {
    const given = text(name)
    if (given === undefined) return fallback
    const value = Number(given)
    if (!Number.isFinite(value) || value < min) throw new ConfigError(`${name} must be a number, at least ${min}.`)
    return value
  }
  const yes = (name: string) => ['1', 'true', 'yes'].includes(text(name)?.toLowerCase() ?? '')
  const no = (name: string) => ['0', 'false', 'no'].includes(text(name)?.toLowerCase() ?? '')

  const port = number('PORT', 8787, 0)
  const given = text('PUBLIC_URL') ?? `http://localhost:${port}`
  if (!URL.canParse(given)) throw new ConfigError('PUBLIC_URL must be a full address, like https://clips.lenqj.ro.')
  const publicUrl = new URL(given)
  if (publicUrl.protocol !== 'http:' && publicUrl.protocol !== 'https:') throw new ConfigError('PUBLIC_URL must start with http:// or https://.')
  if (publicUrl.pathname !== '/' || publicUrl.search || publicUrl.hash) throw new ConfigError('PUBLIC_URL must have no path: the site runs at the root of its address.')

  const workerToken = text('WORKER_TOKEN')
  if (!workerToken || workerToken.length < 32) {
    throw new ConfigError('WORKER_TOKEN is missing or shorter than 32 characters. Run "npm run setup" to write one.')
  }

  return {
    publicUrl,
    host: text('HOST') ?? '127.0.0.1',
    port,
    dataDir: path.resolve(root, text('DATA_DIR') ?? 'data'),
    siteDir: path.resolve(root, text('SITE_DIR') ?? '../app/dist-live'),
    workerToken,
    steamApiKey: text('STEAM_API_KEY'),
    maxDemoBytes: number('MAX_DEMO_MB', 1500, 1) * MB,
    demosAtOnce: number('DEMOS_AT_ONCE', 5, 1),
    montagesAtOnce: number('MONTAGES_AT_ONCE', 3, 1),
    minFreeBytes: number('MIN_FREE_GB', 5, 0) * GB,
    teamPlays: !no('TEAM_PLAYS'),
    trustProxy: yes('TRUST_PROXY'),
  }
}
