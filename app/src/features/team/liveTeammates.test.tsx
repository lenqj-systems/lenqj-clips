import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { WireLibrary } from '../../data/http/wire'
import type { Claim, MatchMate, MatchTeam, TeamPlay } from '../../domain/teammates'
import { ACE, LIBRARY, picture, PLAYER, serverFor, video } from '../../test/liveData'
import { No, type Asked } from '../../test/pretendServer'
import { renderLive } from '../../test/renderLive'

const T = { timeout: 5000 }
const findHeading = (name: string | RegExp, level = 1) => screen.findByRole('heading', { name, level }, T)
const block = () => screen.findByRole('region', { name: 'Your team' }, T)

const matePlay = (id: string, by: string, round: number): TeamPlay => ({ ...ACE, id, by, round, title: '3K with the MP9', weapon: 'MP9', kills: 3, best: false, picture: picture(id), video: video(id) })
const MIHUS = [matePlay('v-m1', 'mihu', 2), matePlay('v-m2', 'mihu', 9)]
const ZYR0S = [matePlay('v-z1', 'zyr0', 17)]

const MATES: readonly MatchMate[] = [
  { name: 'zyr0', onPlatform: true, found: 1, plays: ZYR0S },
  { name: 'mihu', onPlatform: false, found: 2, plays: MIHUS, claimCode: 'mihus-code' },
  { name: 'd4n', onPlatform: false, found: 0, plays: [] },
]
/** The same once mihu signed in, and d4n too. */
const JOINED = MATES.map(({ name, plays }): MatchMate => ({ name, onPlatform: true, found: plays.length, plays }))
const TEAM: MatchTeam = {
  matchId: 'match-1',
  mates: MATES,
  plays: Object.fromEntries([{ ...ACE, by: 'lenqj', best: false }, ...MIHUS, ...ZYR0S].map((play) => [play.id, play])),
  montage: { id: 'v-team', durationSec: 128, picture: picture('v-team'), video: video('v-team'), posted: false, playIds: ['v-m1', 'v-m2', 'v-ace', 'v-z1'], players: ['lenqj', 'zyr0', 'mihu'] },
}
const CODE = '?code=mihus-code'
const CLAIM: Claim = {
  code: 'mihus-code',
  name: 'mihu',
  from: 'lenqj',
  match: { id: 'match-2', gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', playedOn: '2026-12-20T12:30:00.000Z', score: { us: 13, them: 7 } },
  state: 'open',
  plays: MIHUS.map((play) => ({ ...play, video: { wide: `/media/${play.id}/wide.mp4${CODE}`, tall: `/media/${play.id}/tall.mp4${CODE}` } })),
}
const TEAM_ROUTE = 'GET /api/team/matches/match-1'
const CLAIM_ROUTE = 'GET /api/claims/mihus-code'

describe('teammates’ plays on the live site', () => {
  it('come after the player’s own, and show how far they are until each is there', async () => {
    const names = MATES.map(({ name, onPlatform }): MatchMate => ({ name, onPlatform, plays: [] }))
    const server = serverFor(PLAYER, { 'GET /api/library': LIBRARY, [TEAM_ROUTE]: { matchId: 'match-1', mates: names, plays: {}, step: { kind: 'waiting' } } satisfies MatchTeam })
    await renderLive('/plays', server)
    const team = await block()
    expect(within(team).getByText('Their plays come next')).toBeInTheDocument()
    expect(within(team).getByText('zyr0, mihu and d4n')).toBeInTheDocument()
    expect(within(team).queryByRole('listitem')).not.toBeInTheDocument()
    expect(within(team).queryByRole('progressbar')).not.toBeInTheDocument()

    server.on(TEAM_ROUTE, { matchId: 'match-1', mates: names, plays: {}, step: { kind: 'finding' } } satisfies MatchTeam)
    server.tell('team')
    expect(await within(team).findByRole('progressbar', { name: 'Finding your team’s plays' })).not.toHaveAttribute('aria-valuenow')

    const some = names.map((mate): MatchMate => (mate.name === 'mihu' ? { ...mate, found: 2, plays: MIHUS.slice(0, 1), claimCode: 'mihus-code' } : mate))
    server.on(TEAM_ROUTE, { matchId: 'match-1', mates: some, plays: {}, step: { kind: 'cutting', play: 2, plays: 3 } } satisfies MatchTeam)
    server.tell('team')
    expect(await within(team).findByRole('progressbar', { name: 'Cutting your team’s plays' })).toHaveAttribute('aria-valuetext', '2 of 3')
    expect(within(team).getAllByRole('listitem').map((row) => row.textContent)).toEqual(['mihu', 'zyr0', 'd4n'].map((name) => expect.stringContaining(name)))
    expect(within(team).getByRole('button', { name: 'Watch mihu’s 1 play' })).toHaveTextContent('2 plays')
    expect(within(team).getByRole('button', { name: 'Copy mihu’s link' })).toBeInTheDocument()

    server.on(TEAM_ROUTE, TEAM)
    server.tell('team')
    expect(await within(team).findByRole('heading', { name: 'Team montage' })).toBeInTheDocument()
    expect(within(team).queryByRole('progressbar')).not.toBeInTheDocument()
    expect(within(team).getByText('No plays')).toBeInTheDocument()
    expect(within(team).getByText('Has them')).toBeInTheDocument()
  })

  it('can be watched and passed on, but not kept or posted', async () => {
    const { user } = await renderLive('/plays', serverFor(PLAYER, { 'GET /api/library': LIBRARY, [TEAM_ROUTE]: TEAM }))
    await user.click(within(await block()).getByRole('button', { name: 'Watch mihu’s 2 plays' }))
    const viewer = await screen.findByRole('dialog', { name: '3K with the MP9' })
    expect(viewer.querySelector('video')?.src).toContain('/media/v-m1/wide.mp4')
    expect(await within(viewer).findByText('Private until mihu posts it', undefined, T)).toBeInTheDocument()
    for (const name of ['Download', 'Post to community', 'Share']) expect(within(viewer).queryByRole('button', { name })).not.toBeInTheDocument()
    await user.click(within(viewer).getByRole('button', { name: 'Copy mihu’s link' }))
    expect(await navigator.clipboard.readText()).toBe('http://localhost:3000/claim/mihus-code')
  })

  it('make a montage that is posted once everyone in it has theirs', async () => {
    const server = serverFor(PLAYER, { 'GET /api/library': LIBRARY, [TEAM_ROUTE]: TEAM })
    const { user } = await renderLive('/plays', server)
    const team = await block()
    expect(within(team).getByText('4 plays from 3 players')).toBeInTheDocument()
    expect(within(team).getByText('Post it once mihu has theirs')).toBeInTheDocument()
    expect(within(team).getByRole('button', { name: 'Post to community' })).toBeDisabled()

    await user.click(within(team).getByRole('button', { name: /^Watch the team montage, 4 plays, 2:08/ }))
    const viewer = await screen.findByRole('dialog', { name: 'Team montage' })
    expect(viewer.querySelector('video')?.src).toContain('/media/v-team/wide.mp4')
    expect(within(viewer).getByText('1 of 5')).toBeInTheDocument()
    await user.click(within(viewer).getByRole('button', { name: 'Close' }))

    // mihu signs in.
    server.on(TEAM_ROUTE, { ...TEAM, mates: JOINED })
    server.tell('team')
    await waitFor(() => expect(within(team).getAllByText('Has them')).toHaveLength(2))
    server.on('PUT /api/videos/v-team/post', new No(409, 'team-waits', { names: ['mihu', 'kapa'] }))
    await user.click(within(team).getByRole('button', { name: 'Post to community' }))
    expect(await screen.findByText('Post it once mihu and kapa have theirs')).toBeInTheDocument()
    expect(within(team).getByRole('button', { name: 'Post to community' })).toBeEnabled()

    server.on('PUT /api/videos/v-team/post', ({ body }: Asked) => {
      const { on } = body as { on: boolean }
      server.on(TEAM_ROUTE, { ...TEAM, mates: JOINED, montage: TEAM.montage && { ...TEAM.montage, posted: on } })
      return undefined
    })
    await user.click(within(team).getByRole('button', { name: 'Post to community' }))
    expect(await within(team).findByRole('button', { name: 'Posted' })).toBeInTheDocument()
    expect(within(team).getByText('Anyone can watch it')).toBeInTheDocument()
  })

  it('leave a match as it is where there is nobody to show', async () => {
    const [match] = LIBRARY.matches
    if (!match) throw new Error('The library is empty.')
    const server = serverFor(PLAYER, { 'GET /api/library': { ...LIBRARY, matches: [{ ...match, uploadedBy: 'zyr0' }] }, [TEAM_ROUTE]: null })
    await renderLive('/plays', server)
    expect(await screen.findByText('Premier, from zyr0', undefined, T)).toBeInTheDocument()
    await waitFor(() => expect(server.times(TEAM_ROUTE)).toBe(1))
    expect(screen.queryByRole('region', { name: 'Your team' })).not.toBeInTheDocument()
  })
})

describe('a teammate’s link on the live site', () => {
  it('shows their plays, and signs them in at Steam', async () => {
    const { user } = await renderLive('/claim/mihus-code', serverFor(null, { [CLAIM_ROUTE]: CLAIM }))
    expect((await findHeading('mihu, you have 2 plays')).nextSibling).toHaveTextContent('From lenqj’s demo of Inferno 13–7, 20 Dec')
    expect(screen.getByText('They stay private until you post them')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /^Watch 3K with the MP9/ })[0] as HTMLElement)
    const viewer = await screen.findByRole('dialog', { name: '3K with the MP9' })
    expect(viewer.querySelector('video')?.src).toContain(`/media/v-m1/wide.mp4${CODE}`)
    expect(await within(viewer).findByText('Sign in to keep it', undefined, T)).toBeInTheDocument()

    const left = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign: left })
    await user.click(within(viewer).getByRole('button', { name: 'Sign in with Steam' }))
    expect(left).toHaveBeenCalledWith(expect.stringMatching(/^\/auth\/steam\?next=%2Fclaim%2Fmihus-code/))
  })

  it('speaks of a single play as one', async () => {
    const one: Claim = { ...CLAIM, plays: CLAIM.plays.slice(0, 1) }
    const server = serverFor(null, { [CLAIM_ROUTE]: one })
    const guest = await renderLive('/claim/mihus-code', server)
    await findHeading('mihu, you have 1 play')
    expect(screen.getByText('It stays private until you post it')).toBeInTheDocument()
    guest.unmount()

    const zyr0 = serverFor({ player: { id: 'zyr0', name: 'zyr0' }, linked: [] }, { [CLAIM_ROUTE]: one })
    const other = await renderLive('/claim/mihus-code', zyr0)
    await findHeading('1 play for mihu')
    expect(screen.getByText('You’re signed in as zyr0. Only mihu’s own account can take it.')).toBeInTheDocument()
    expect(screen.getByText('It stays private until mihu posts it')).toBeInTheDocument()
    other.unmount()

    const yours: Claim = { ...one, state: 'yours', plays: MIHUS.slice(0, 1) }
    await renderLive('/claim/mihus-code', serverFor({ player: { id: 'mihu', name: 'mihu' }, linked: [] }, { [CLAIM_ROUTE]: yours, 'GET /api/videos/v-m1/post': { on: false } }))
    await findHeading('It’s yours, mihu')
  })

  it('gives them the plays, to do all there is to do with them', async () => {
    const mihu = { player: { id: 'mihu', name: 'mihu' }, linked: [] }
    const yours: Claim = { ...CLAIM, state: 'yours', plays: MIHUS }
    const server = serverFor(mihu, { [CLAIM_ROUTE]: yours, 'GET /api/videos/v-m1/post': { on: false }, 'GET /api/videos/v-solo/post': { on: false } })
    const { user } = await renderLive('/claim/mihus-code', server)
    await findHeading('They’re yours, mihu')
    // Their montage is not there yet, so the way on is My plays.
    expect(screen.getByText('2 plays, now in My plays')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open My plays' })).toHaveAttribute('href', '/plays')
    expect(screen.queryByText('Your montage')).not.toBeInTheDocument()

    const [match] = LIBRARY.matches
    if (!match) throw new Error('The library is empty.')
    const montage = { id: 'v-solo', durationSec: 45, picture: picture('v-solo'), video: video('v-solo'), posted: false }
    const library: WireLibrary = {
      matches: [{ ...match, id: 'match-2', uploadedBy: 'lenqj', playIds: ['v-m1', 'v-m2'], montage: { ...montage, matchId: 'match-2', playIds: ['v-m1', 'v-m2'] } }],
      plays: Object.fromEntries(MIHUS.map((play) => [play.id, play])),
    }
    server.on(CLAIM_ROUTE, { ...yours, montage }).on('GET /api/library', library)
    server.tell('library')
    expect(await screen.findByText('Your montage')).toBeInTheDocument()
    expect(screen.getByText('2 plays and a 0:45 montage, now in My plays')).toBeInTheDocument()
    expect(screen.getByText('Private until you post')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Watch your montage, 0:45' }))
    const viewer = await screen.findByRole('dialog', { name: 'Inferno 13–7' })
    for (const name of [/^Download/, 'Post to community', 'Share']) expect(await within(viewer).findByRole('button', { name }, T)).toBeInTheDocument()
    await user.click(within(viewer).getAllByRole('button', { name: 'Next' })[0] as HTMLElement)
    expect(await screen.findByRole('dialog', { name: '3K with the MP9' })).toBeInTheDocument()
  })

  it('tells someone else whose plays they are, and how their player gets them', async () => {
    await renderLive('/claim/mihus-code', serverFor(PLAYER, { [CLAIM_ROUTE]: CLAIM }))
    await findHeading('2 plays for mihu')
    expect(screen.getByText('You’re signed in as lenqj. Only mihu’s own account can take them.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Steam' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'mihu’s plays' })).toBeInTheDocument()
  })

  it('keeps them from everyone once their player has them', async () => {
    const taken: Claim = { ...CLAIM, state: 'taken', plays: [] }
    const server = serverFor(null, { [CLAIM_ROUTE]: taken })
    const { unmount } = await renderLive('/claim/mihus-code', server)
    await findHeading('mihu has these plays')
    expect(screen.getByText('If you’re mihu, sign in to see them')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Steam' })).toBeInTheDocument()
    unmount()

    await renderLive('/claim/mihus-code', serverFor(PLAYER, { [CLAIM_ROUTE]: taken }))
    await findHeading('mihu has these plays')
    expect(screen.getByText('Private until mihu posts them')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toBeInTheDocument()
  })

  it('tells a link that means nothing from one that did not load', async () => {
    const server = serverFor(null, { 'GET /api/claims/old': new No(500, 'broken') })
    const { user } = await renderLive('/claim/old', server)
    await findHeading('This page didn’t load')
    server.on('GET /api/claims/old', new No(404, 'not-found'))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await findHeading('This link doesn’t work')
    expect(screen.getByText('Ask your teammate for a new one')).toBeInTheDocument()
  })
})
