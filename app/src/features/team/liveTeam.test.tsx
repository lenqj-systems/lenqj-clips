import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WireTeam, WireTeamMatch } from '../../data/http/wire'
import type { Invite, TeamLine, TeamMontage, WaitingInvite } from '../../domain/team'
import type { TeamPlay } from '../../domain/teammates'
import { ACE, LIBRARY, picture, PLAYER, serverFor, video } from '../../test/liveData'
import { No, type Asked } from '../../test/pretendServer'
import { renderLive } from '../../test/renderLive'

const T = { timeout: 5000 }
const findHeading = (name: string | RegExp, level = 1) => screen.findByRole('heading', { name, level }, T)
const button = (name: string | RegExp) => screen.findByRole('button', { name }, T)

const line = (name: string, rating: number): TeamLine => ({
  name,
  kills: 20,
  deaths: 14,
  assists: 3,
  adr: 82,
  headshots: 45,
  kast: 74,
  rating,
  openingWon: 1,
  openingLost: 1,
  clutchesWon: 0,
  clutches: 0,
  flashAssists: 2,
})
const play = (id: string, by: string, round: number): TeamPlay => ({ ...ACE, id, matchId: 'inferno', by, round, title: '3K with the MP9', weapon: 'MP9', kills: 3, best: false, picture: picture(id), video: video(id) })
const MINE: TeamPlay = { ...ACE, matchId: 'inferno', by: 'lenqj', best: false }
const ZYR0S = play('v-z1', 'zyr0', 17)
const D4NS = play('v-d1', 'd4n', 3)

const INFERNO: WireTeamMatch = {
  matchId: 'inferno',
  gameId: 'cs2',
  mapId: 'inferno',
  sourceId: 'premier',
  playedOn: '2026-12-20T19:30:00.000Z',
  score: { us: 13, them: 7 },
  picture: picture('v-ace'),
  opponent: { name: 'Night Owls', tag: 'NGO' },
  rounds: Array.from({ length: 20 }, (_, i) => ({ won: i < 13, side: i < 12 ? ('CT' as const) : ('T' as const), buy: 'full' as const, firstKill: i % 2 === 0 })),
  lines: { lenqj: line('lenqj', 1.31), zyr0: line('zyr0', 1.02), d4n: line('d4n', 0.94) },
  them: [line('owl', 0.9)],
  plays: [
    { by: 'd4n', playId: 'v-d1', round: 3 },
    { by: 'lenqj', playId: 'v-ace', round: 12 },
    { by: 'zyr0', playId: 'v-z1', round: 17 },
  ],
}
/** A draw nobody has a play of, from a demo that says little about its rounds. */
const MIRAGE: WireTeamMatch = {
  matchId: 'mirage',
  gameId: 'cs2',
  mapId: 'mirage',
  sourceId: 'premier',
  playedOn: '2026-12-18T19:30:00.000Z',
  score: { us: 12, them: 12 },
  rounds: Array.from({ length: 24 }, (_, i) => ({ won: i % 2 === 0 })),
  lines: { lenqj: line('lenqj', 0.98), zyr0: line('zyr0', 1.1), d4n: line('d4n', 1.0) },
  them: [],
  plays: [],
}
const TEAM: WireTeam = {
  id: 'team-1',
  name: 'Late Round',
  tag: 'LTR',
  members: [
    { id: 'm-1', name: 'lenqj', you: true, status: 'joined', handle: 'lenqj' },
    { id: 'm-2', name: 'zyr0', you: false, status: 'joined', handle: 'zyr0' },
    { id: 'm-3', name: 'd4n', you: false, status: 'invited', inviteCode: 'd4ns-code' },
  ],
  inviteCode: 'teams-code',
  lead: true,
  matches: [INFERNO, MIRAGE],
  plays: { 'v-ace': MINE, 'v-z1': ZYR0S, 'v-d1': D4NS },
  montages: [],
}
const MONTAGE: TeamMontage = {
  id: 'v-team',
  title: 'Inferno 13–7',
  matchIds: ['inferno'],
  playIds: ['v-ace', 'v-z1'],
  players: ['lenqj', 'zyr0'],
  durationSec: 52,
  picture: picture('v-ace'),
  madeAt: '2026-12-21T10:00:00.000Z',
  status: { kind: 'waiting', ahead: 0 },
  by: 'lenqj',
  waitsFor: [],
}
const READY: TeamMontage['status'] = { kind: 'ready', posted: false, video: video('v-team') }
const withMontage = (more: Partial<TeamMontage>): WireTeam => ({ ...TEAM, montages: [{ ...MONTAGE, ...more }] })

const INVITE: Invite = {
  code: 'my-code',
  team: { name: 'Late Round', tag: 'LTR' },
  name: 'lenqj',
  members: [{ name: 'zyr0' }, { name: 'mihu' }],
  record: { won: 11, lost: 5, drawn: 0 },
  plays: [],
  playCount: 0,
  matches: {},
  accepted: false,
}
const WAITING: WaitingInvite = { code: INVITE.code, team: INVITE.team, members: INVITE.members, record: INVITE.record }
const TEAM_ROUTE = 'GET /api/team'
const INVITES_ROUTE = 'GET /api/team/invites'
const INVITE_ROUTE = 'GET /api/invites/my-code'
const ACCEPT_ROUTE = 'POST /api/invites/my-code/accept'

afterEach(() => window.sessionStorage.clear())

describe('the team on the live site', () => {
  it('shows its matches as they ended, and the map where there is no play to show', async () => {
    await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: TEAM, 'GET /api/library': LIBRARY }))
    await findHeading('Late Round')
    expect(screen.getByText('in the last 30 days')).toBeInTheDocument()
    const [won, drawn] = within(screen.getByRole('region', { name: 'Matches' })).getAllByRole('link')
    expect(won).toHaveAccessibleName(/^Inferno 13–7, Premier vs Night Owls, 20\sDec\. Best player: You, 1\.31\. 3 plays\. Win$/)
    expect(drawn).toHaveAccessibleName(/^Mirage 12–12, Premier, 18\sDec\. Best player: zyr0, 1\.10\. No plays\. Draw$/)
    expect(drawn?.querySelector('img')?.getAttribute('src')).toBeTruthy()
    const recent = within(screen.getByRole('region', { name: 'Last 30 days' }))
    expect(recent.getByText('1–0, 1 draw')).toBeInTheDocument()
    const maps = recent.getAllByRole('listitem').map((row) => row.textContent)
    expect(maps).toEqual(['Inferno1–0', 'Mirage1 draw'])
  })

  it('offers the first montage, out of the newest match that can have one', async () => {
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: TEAM, 'GET /api/library': LIBRARY, 'POST /api/team/montages': undefined })
    const { user } = await renderLive('/team', server)
    const offer = within(await screen.findByRole('region', { name: 'Montages' }, T)).getByRole('region', { name: 'Inferno 13–7' })
    expect(within(offer).getByText('2 plays from 2 players')).toBeInTheDocument()

    server.on(TEAM_ROUTE, withMontage({ status: { kind: 'making' } }))
    await user.click(within(offer).getByRole('button', { name: 'Make the montage' }))
    expect(await server.sent('POST /api/team/montages')).toEqual({ matchId: 'inferno' })
    expect(await screen.findByRole('progressbar', { name: 'Making the team montage' }, T)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the montage' })).not.toBeInTheDocument()
  })

  it('says what montages wait for while there is none to make', async () => {
    const [me, zyr0, d4n] = TEAM.members
    if (!me || !zyr0 || !d4n) throw new Error('the team has three players')
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: { ...TEAM, members: [me, { ...zyr0, status: 'invited' }, d4n] } satisfies WireTeam })
    await renderLive('/team', server)
    expect(await screen.findByText('Montages start once your teammates join', undefined, T)).toBeInTheDocument()

    server.on(TEAM_ROUTE, { ...TEAM, matches: [{ ...INFERNO, coming: true }, MIRAGE] } satisfies WireTeam)
    server.tell('team')
    expect(await screen.findByText('Montages start once the plays are in', undefined, T)).toBeInTheDocument()

    server.on(TEAM_ROUTE, { ...TEAM, matches: [MIRAGE] } satisfies WireTeam)
    server.tell('team')
    expect(await screen.findByText('Montages take plays from two or more of you', undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the montage' })).not.toBeInTheDocument()
  })

  it('says what a new team waits for, with one thing to do', async () => {
    await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: { ...TEAM, matches: [], plays: {} } satisfies WireTeam }))
    await findHeading('Late Round')
    expect(screen.getByText('Matches with three or more of you show up here')).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByRole('button', { name: 'Upload a demo' })).toBeInTheDocument()
    for (const name of ['Montages', 'Matches', 'Last 30 days']) expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Players' })).toBeInTheDocument()
  })

  it('makes the montage of a match, and shows how far it is until it is there', async () => {
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: TEAM, 'GET /api/library': LIBRARY, 'POST /api/team/montages': undefined })
    const { user } = await renderLive('/team/matches/inferno', server)
    const panel = await screen.findByRole('region', { name: 'Montage' }, T)
    // d4n was only asked in: his play is not the team's yet.
    expect(within(panel).getByText('2 plays from 2 players')).toBeInTheDocument()

    server.on(TEAM_ROUTE, withMontage({ status: { kind: 'waiting', ahead: 1 } }))
    await user.click(within(panel).getByRole('button', { name: 'Make the montage' }))
    expect(await server.sent('POST /api/team/montages')).toEqual({ matchId: 'inferno' })
    expect(await screen.findByText('1 montage ahead', undefined, T)).toBeInTheDocument()

    server.on(TEAM_ROUTE, withMontage({ status: { kind: 'making' } }))
    server.tell('team')
    expect(await screen.findByRole('progressbar', { name: 'Making the team montage' }, T)).toBeInTheDocument()

    server.on(TEAM_ROUTE, withMontage({ status: { kind: 'failed' } })).on('POST /api/team/montages/v-team/retry', undefined)
    server.tell('team')
    await user.click(await button('Try Inferno 13–7 again'))
    await server.sent('POST /api/team/montages/v-team/retry')

    server.on(TEAM_ROUTE, withMontage({ status: READY })).on('PUT /api/videos/v-team/post', undefined)
    server.tell('team')
    await user.click(await button('Post to community'))
    expect(await server.sent('PUT /api/videos/v-team/post')).toEqual({ on: true })
    await user.click(await button(/^Watch Inferno 13–7, 2 plays, 0:52$/))
    const viewer = await screen.findByRole('dialog', { name: 'Inferno 13–7' })
    expect(viewer.querySelector('video')?.src).toContain('/media/v-team/wide.mp4')
  })

  it('shows the last three montages, and the rest when asked', async () => {
    const montages = ['Nuke 13–4', 'Anubis 13–9', 'Inferno 13–7', 'Dust II 13–11', 'Mirage 13–5'].map((title, i) => ({ ...MONTAGE, id: `v-team-${i}`, title, status: READY }))
    const { user } = await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: { ...TEAM, montages }, 'GET /api/library': LIBRARY }))
    const section = await screen.findByRole('region', { name: 'Montages' }, T)
    const shown = () => within(section).getAllByRole('button', { name: /^Watch / }).map((card) => card.getAttribute('aria-label')?.split(',')[0])

    expect(shown()).toEqual(['Watch Nuke 13–4', 'Watch Anubis 13–9', 'Watch Inferno 13–7'])
    await user.click(within(section).getByRole('button', { name: 'Show all 5 montages' }))
    expect(shown()).toHaveLength(5)
    await user.click(within(section).getByRole('button', { name: 'Show fewer montages' }))
    expect(shown()).toHaveLength(3)
  })

  it('gives the link of each player a montage waits for, and a way to make it without them', async () => {
    const waiting = withMontage({
      status: READY,
      players: ['lenqj', 'zyr0', 'd4n', 'mihu'],
      waitsFor: [
        { name: 'd4n', claimCode: 'd4ns-plays' },
        { name: 'mihu', claimCode: 'mihus-plays' },
      ],
    })
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: waiting, 'GET /api/library': LIBRARY, 'POST /api/team/montages': undefined })
    const { user } = await renderLive('/team/matches/inferno', server)
    expect(await screen.findByText('Post it once d4n and mihu have theirs', undefined, T)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Post to community' })).toBeDisabled()
    // d4n was asked into the team; mihu only played with them.
    await user.click(screen.getByRole('button', { name: 'Copy d4n’s link' }))
    expect(await navigator.clipboard.readText()).toBe('http://localhost:3000/team/join/d4ns-code')
    await user.click(screen.getByRole('button', { name: 'Copy mihu’s link' }))
    expect(await navigator.clipboard.readText()).toBe('http://localhost:3000/claim/mihus-plays')

    server.on(TEAM_ROUTE, { ...waiting, montages: [{ ...MONTAGE, id: 'v-new' }, ...waiting.montages] } satisfies WireTeam)
    await user.click(screen.getByRole('button', { name: 'Make one without them' }))
    expect(await server.sent('POST /api/team/montages')).toEqual({ matchId: 'inferno' })
    expect(await screen.findByText('Next in line', undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Make one without/ })).not.toBeInTheDocument()
  })

  it('makes none without them when that leaves one player', async () => {
    const waiting = withMontage({ status: READY, playIds: ['v-ace', 'v-d1'], players: ['lenqj', 'd4n'], waitsFor: [{ name: 'd4n' }] })
    await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: { ...waiting, plays: { 'v-ace': MINE, 'v-d1': D4NS } }, 'GET /api/library': LIBRARY }))
    expect(await screen.findByText('Post it once d4n has theirs', undefined, T)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Montages' })).getByRole('button', { name: 'Copy d4n’s link' })).toHaveTextContent('Copy link')
    expect(screen.queryByRole('button', { name: /^Make one without/ })).not.toBeInTheDocument()
  })

  it('leaves posting to whoever made it', async () => {
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: withMontage({ status: READY, by: 'zyr0' }) })
    await renderLive('/team', server)
    expect(await screen.findByText('Only zyr0 can post it', undefined, T)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Post to community' })).not.toBeInTheDocument()

    server.on(TEAM_ROUTE, withMontage({ status: { ...READY, posted: true }, by: 'zyr0', postedAt: '2026-12-22T10:00:00.000Z' }))
    server.tell('team')
    expect(await screen.findByText('zyr0 posted it', undefined, T)).toBeInTheDocument()
    expect(screen.getByText('Posted 22 Dec')).toBeInTheDocument()
  })

  it('opens the player’s own plays as theirs, and a teammate’s only to watch', async () => {
    const { user } = await renderLive('/team/matches/inferno', serverFor(PLAYER, { [TEAM_ROUTE]: TEAM, 'GET /api/library': LIBRARY }))
    await user.click(await button(/^Watch AK-47 ace/))
    const own = await screen.findByRole('dialog', { name: 'AK-47 ace' })
    expect(await within(own).findByRole('button', { name: 'Download' }, T)).toBeInTheDocument()
    await user.click(within(own).getByRole('button', { name: 'Close' }))

    await user.click(await button(/^Watch 3K with the MP9, zyr0/))
    const theirs = await screen.findByRole('dialog', { name: '3K with the MP9' })
    expect(await within(theirs).findByText('zyr0 has it', undefined, T)).toBeInTheDocument()
    expect(within(theirs).queryByRole('button', { name: 'Download' })).not.toBeInTheDocument()
  })

  it('says nothing of sides and first kills a demo does not tell', async () => {
    await renderLive('/team/matches/mirage', serverFor(PLAYER, { [TEAM_ROUTE]: TEAM }))
    await findHeading('Late Round 12 to 12')
    expect(screen.getAllByText('Draw')).not.toHaveLength(0)
    expect(screen.queryByText(/side$/)).not.toBeInTheDocument()
    expect(screen.queryByText('Pistol rounds')).not.toBeInTheDocument()
    expect(screen.queryByText('Our first kill')).not.toBeInTheDocument()
    expect(screen.getByText('No plays in this match')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the montage' })).not.toBeInTheDocument()
  })

  it('says it when plays are still being made', async () => {
    const none: WireTeam = { ...TEAM, matches: [{ ...INFERNO, coming: true, plays: [] }] }
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: none })
    const { router } = await renderLive('/team', server)
    expect(await screen.findByRole('link', { name: /^Inferno 13–7.* Plays on their way\. Win$/ }, T)).toBeInTheDocument()
    await router.navigate('/team/matches/inferno')
    expect(await screen.findByText('Plays from this match are on their way', undefined, T)).toBeInTheDocument()

    // Some are there: there is no montage to offer before the rest are.
    server.on(TEAM_ROUTE, { ...none, matches: [{ ...INFERNO, coming: true }] } satisfies WireTeam)
    server.tell('team')
    expect(await screen.findByText('More plays are on their way', undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the montage' })).not.toBeInTheDocument()
  })

  it('takes a player out, and lets the player go', async () => {
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: TEAM, 'DELETE /api/team/members/m-3': undefined, 'POST /api/team/leave': undefined, [INVITES_ROUTE]: [] })
    const { user } = await renderLive('/team', server)
    const players = await screen.findByRole('region', { name: 'Players' }, T)
    await user.click(within(players).getByRole('button', { name: 'Edit the players' }))
    await user.click(within(players).getByRole('button', { name: 'Remove d4n' }))
    await user.click(within(players).getByRole('button', { name: 'Remove' }))
    await server.sent('DELETE /api/team/members/m-3')

    await user.click(within(players).getByRole('button', { name: 'Leave Late Round' }))
    server.on(TEAM_ROUTE, null)
    await user.click(within(players).getByRole('button', { name: 'Leave' }))
    await findHeading('No team yet')
    expect(server.times('POST /api/team/leave')).toBe(1)
  })

  it('leaves the others to whoever looks after the team', async () => {
    await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: { ...TEAM, lead: false } satisfies WireTeam }))
    const players = await screen.findByRole('region', { name: 'Players' }, T)
    expect(within(players).queryByRole('button', { name: 'Edit the players' })).not.toBeInTheDocument()
    expect(within(players).getByRole('button', { name: 'Leave Late Round' })).toBeInTheDocument()
  })
})

describe('making a team on the live site', () => {
  it('starts from the players in the demos', async () => {
    const candidate = (id: string, name: string, together: number, onPlatform = false) => ({ id, name, together, onPlatform })
    const server = serverFor(PLAYER, {
      [TEAM_ROUTE]: null,
      'GET /api/team/candidates': {
        you: { id: 'c-0', name: 'lenqj' },
        candidates: [candidate('c-1', 'zyr0', 6, true), candidate('c-2', 'mihu', 5), candidate('c-3', 'someone', 1)],
        matches: [{ matchId: 'inferno', won: true, plays: { 'c-0': 2, 'c-1': 1, 'c-2': 0 } }],
      },
      'POST /api/team': ({ body }: Asked) => ({ team: { name: (body as { name: string }).name, tag: 'NGS' }, invites: [{ name: 'zyr0', sent: true }, { name: 'mihu', sent: false, code: 'mihus-code' }] }),
    })
    const { user } = await renderLive('/team/new', server)
    await findHeading('Make a team')
    // Someone they were with once is no teammate yet.
    expect(screen.getByRole('checkbox', { name: /^zyr0/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /^someone/ })).not.toBeChecked()

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Night Shift')
    await user.click(screen.getByRole('button', { name: 'Make the team' }))
    await findHeading('Night Shift is ready')
    expect(await server.sent('POST /api/team')).toEqual({ name: 'Night Shift', tag: 'NGS', players: ['c-1', 'c-2'] })
    expect(screen.getByText('Invite sent')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy mihu’s link' }))
    expect(await navigator.clipboard.readText()).toBe('http://localhost:3000/team/join/mihus-code')
  })

  it('asks for a demo while there is nobody to pick', async () => {
    const nobody = { you: { id: 'c-0', name: 'lenqj' }, candidates: [], matches: [] }
    await renderLive('/team/new', serverFor(PLAYER, { [TEAM_ROUTE]: null, 'GET /api/team/candidates': nobody }))
    await findHeading('Make a team')
    expect(screen.getByText('Your teammates show up here')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the team' })).not.toBeInTheDocument()
  })

  it('says why it did not work', async () => {
    const candidates = {
      you: { id: 'c-0', name: 'lenqj' },
      candidates: ['zyr0', 'mihu'].map((name) => ({ id: name, name, together: 3, onPlatform: false })),
      matches: [],
    }
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: null, 'GET /api/team/candidates': candidates, 'POST /api/team': new No(409, 'in-a-team') })
    const { user } = await renderLive('/team/new', server)
    await user.type(await screen.findByRole('textbox', { name: 'Name' }, T), 'Night Shift')
    await user.click(screen.getByRole('button', { name: 'Make the team' }))
    expect(await screen.findByText('You’re in a team already. Leave it first.', undefined, T)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make the team' })).toBeEnabled()
  })
})

describe('an invite on the live site', () => {
  it('waits on Team, and one press joins', async () => {
    const server = serverFor(PLAYER, { [TEAM_ROUTE]: null, [INVITES_ROUTE]: [WAITING], [INVITE_ROUTE]: INVITE, [ACCEPT_ROUTE]: undefined })
    const { user } = await renderLive('/team', server)
    await findHeading('lenqj, join Late Round')
    expect(screen.getAllByRole('link', { name: /^Team.*1 invite/ })).not.toHaveLength(0)
    expect(screen.getByText(/11–5 in the last 30 days/)).toBeInTheDocument()

    server.on(TEAM_ROUTE, { ...TEAM, lead: false }).on(INVITES_ROUTE, [])
    await user.click(screen.getByRole('button', { name: 'Join the team' }))
    await findHeading('Late Round')
    expect(server.times(ACCEPT_ROUTE)).toBe(1)
  })

  it('can be one of many', async () => {
    const other: WaitingInvite = { ...WAITING, code: 'other-code', team: { name: 'Night Shift', tag: 'NGS' }, record: { won: 0, lost: 0, drawn: 0 } }
    await renderLive('/team', serverFor(PLAYER, { [TEAM_ROUTE]: null, [INVITES_ROUTE]: [WAITING, other] }))
    await findHeading('2 teams want you in')
    expect(screen.getByRole('link', { name: /Night Shift/ })).toHaveAttribute('href', '/team/join/other-code')
    expect(screen.getByRole('link', { name: 'Make your own team' })).toHaveAttribute('href', '/team/new')
  })

  it('signs a visitor in first, and joins once they are back', async () => {
    const { name, ...rest } = INVITE
    const server = serverFor(null, { [INVITE_ROUTE]: { ...INVITE, name: 'mihu' }, [ACCEPT_ROUTE]: undefined })
    const { user, unmount } = await renderLive('/team/join/my-code', server)
    expect(name).toBe('lenqj')
    await findHeading('mihu, join Late Round')
    const left = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign: left })
    await user.click(screen.getByRole('button', { name: 'Sign in with Steam' }))
    await waitFor(() => expect(left).toHaveBeenCalledWith(`/auth/steam?next=${encodeURIComponent('/team/join/my-code')}`))
    expect(server.times(ACCEPT_ROUTE)).toBe(0)
    unmount()
    vi.unstubAllGlobals()

    // Steam sends them back: the same tab, now with an account.
    const back = serverFor({ player: { id: 'mihu', name: 'mihu' }, linked: [] }, { [INVITE_ROUTE]: { ...INVITE, name: 'mihu' } })
    back.on(ACCEPT_ROUTE, () => {
      back.on(INVITE_ROUTE, { ...rest, name: 'mihu', accepted: true })
      return undefined
    })
    await renderLive('/team/join/my-code', back)
    await findHeading('You’re in, mihu')
    expect(back.times(ACCEPT_ROUTE)).toBe(1)
  })

  it('joins nobody by being opened', async () => {
    const server = serverFor(PLAYER, { [INVITE_ROUTE]: INVITE, [ACCEPT_ROUTE]: undefined })
    await renderLive('/team/join/my-code', server)
    expect(await button('Join the team')).toBeInTheDocument()
    expect(server.times(ACCEPT_ROUTE)).toBe(0)
  })

  it('says why it cannot be used, and what to do instead', async () => {
    const server = serverFor(PLAYER, { [INVITE_ROUTE]: { ...INVITE, name: 'mihu', blocked: 'not-yours' } satisfies Invite })
    await renderLive('/team/join/my-code', server)
    await findHeading('An invite for mihu')
    expect(screen.getByText('You’re signed in as lenqj. Only mihu’s own account can use it.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in with Steam' })).toBeInTheDocument()

    server.on(INVITE_ROUTE, { ...INVITE, blocked: 'in-a-team' } satisfies Invite)
    server.tell('team')
    expect(await screen.findByRole('link', { name: 'Go to your team' }, T)).toHaveAttribute('href', '/team')

    server.on(INVITE_ROUTE, { ...INVITE, blocked: 'team-full' } satisfies Invite)
    server.tell('team')
    expect(await screen.findByText('The team is full. Ask them to make room for you.', undefined, T)).toBeInTheDocument()

    server.on(INVITE_ROUTE, new No(404, 'not-found'))
    server.tell('team')
    await findHeading('This link doesn’t work')
    expect(screen.getByText('Ask your team for a new one')).toBeInTheDocument()
  })
})
