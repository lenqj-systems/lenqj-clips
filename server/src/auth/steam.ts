import type { Profile } from '../players/players.ts'

/**
 * Sign-in with Steam, over OpenID 2.0: the player signs in on Steam's own page, Steam sends them back with
 * a signed answer, and we ask Steam whether that answer is really its own. We never see a password.
 */

const OPENID = 'https://steamcommunity.com/openid/login'
const NS = 'http://specs.openid.net/auth/2.0'
const ACCOUNT = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/
/** Everything Steam's signature has to cover, or the answer could have been changed on its way. */
const SIGNED = ['signed', 'op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle']
const ANSWER_LASTS_MS = 60 * 60 * 1000
const TIMEOUT_MS = 10_000

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>

/** The way in and what Steam knows about someone; tests bring their own. */
export interface SignIn {
  /** Where to send the player, and where Steam should send them back. */
  startUrl(returnTo: string): string
  /** The Steam ID behind the answer and the answer's one-time number, or undefined when it is not Steam's. */
  verify(answer: URLSearchParams, returnTo: string, now: Date): Promise<{ steamId: string; nonce: string } | undefined>
  /** Their public name and picture, or undefined when Steam does not say. */
  profile(steamId: string): Promise<Profile | undefined>
}

export class Steam implements SignIn {
  readonly #fetch: Fetch
  readonly #realm: string
  readonly #apiKey: string | undefined

  constructor(options: { realm: string; apiKey: string | undefined; fetch?: Fetch }) {
    this.#realm = options.realm
    this.#apiKey = options.apiKey
    this.#fetch = options.fetch ?? fetch
  }

  startUrl(returnTo: string): string {
    const url = new URL(OPENID)
    url.search = new URLSearchParams({
      'openid.ns': NS,
      'openid.mode': 'checkid_setup',
      'openid.return_to': returnTo,
      'openid.realm': this.#realm,
      'openid.identity': `${NS}/identifier_select`,
      'openid.claimed_id': `${NS}/identifier_select`,
    }).toString()
    return url.href
  }

  async verify(answer: URLSearchParams, returnTo: string, now: Date): Promise<{ steamId: string; nonce: string } | undefined> {
    const names = [...answer.keys()].filter((name) => name.startsWith('openid.'))
    // A name given twice could be read one way by us and another by Steam.
    if (new Set(names).size !== names.length) return undefined
    const said = (name: string) => answer.get(`openid.${name}`) ?? ''

    const claimed = ACCOUNT.exec(said('claimed_id'))?.[1]
    const nonce = said('response_nonce')
    const signed = said('signed').split(',')
    const sentAt = Date.parse(nonce.slice(0, 20))
    const fits =
      said('ns') === NS &&
      said('mode') === 'id_res' &&
      said('op_endpoint') === OPENID &&
      said('return_to') === returnTo &&
      said('identity') === said('claimed_id') &&
      SIGNED.every((name) => signed.includes(name)) &&
      Math.abs(now.getTime() - sentAt) < ANSWER_LASTS_MS
    if (!claimed || !fits) return undefined

    const question = new URLSearchParams(names.map((name): [string, string] => [name, answer.get(name) ?? '']))
    question.set('openid.mode', 'check_authentication')
    const reply = await this.#fetch(OPENID, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: question.toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const lines = reply.ok ? (await reply.text()).split('\n') : []
    return lines.includes('is_valid:true') ? { steamId: claimed, nonce } : undefined
  }

  async profile(steamId: string): Promise<Profile | undefined> {
    try {
      return this.#apiKey ? await this.#fromApi(steamId, this.#apiKey) : await this.#fromPage(steamId)
    } catch {
      // Steam's profile service comes and goes; signing in does not wait for it. (The address holds the key: it is not logged.)
      return undefined
    }
  }

  async #fromApi(steamId: string, key: string): Promise<Profile | undefined> {
    const query = new URLSearchParams({ key, steamids: steamId })
    const reply = await this.#fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!reply.ok) return undefined
    const { response } = (await reply.json()) as { response?: { players?: { personaname?: string; avatarfull?: string }[] } }
    const player = response?.players?.[0]
    return player?.personaname ? { name: player.personaname, avatar: ownPicture(player.avatarfull) } : undefined
  }

  /** The same facts from the profile's public XML page, which needs no key. */
  async #fromPage(steamId: string): Promise<Profile | undefined> {
    const reply = await this.#fetch(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!reply.ok) return undefined
    const page = await reply.text()
    const field = (name: string) => new RegExp(`<${name}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${name}>`).exec(page)?.[1]
    const name = field('steamID')
    return name ? { name, avatar: ownPicture(field('avatarFull')) } : undefined
  }
}

/** The site's pages may only load pictures from Steam's own servers. */
function ownPicture(address: string | undefined): string | undefined {
  if (!address || !URL.canParse(address)) return undefined
  const url = new URL(address)
  return url.protocol === 'https:' && url.hostname.endsWith('.steamstatic.com') ? url.href : undefined
}
