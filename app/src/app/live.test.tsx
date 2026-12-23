import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { WireLibrary } from '../data/http/wire'
import type { Clip, CommunityFeed, Creator, Demo, DemoStatus, Play, Session } from '../domain/types'
import { GONE, No, PretendServer, type Asked } from '../test/pretendServer'
import { renderLive } from '../test/renderLive'

const T = { timeout: 5000 }
const findHeading = (name: string | RegExp, level = 1) => screen.findByRole('heading', { name, level }, T)

const PLAYER: Session = { player: { id: 'lenqj', name: 'lenqj' }, linked: [] }
const EMPTY_FEED: CommunityFeed = { trending: [], fragmovies: [], fresh: [], creators: [] }
const EMPTY_LIBRARY: WireLibrary = { matches: [], plays: {} }

const video = (id: string) => ({ wide: `/media/${id}/wide.mp4`, tall: `/media/${id}/tall.mp4` })
const picture = (id: string) => ({ src: `/media/${id}/poster.jpg` })

const ACE: Play = {
  id: 'v-ace',
  matchId: 'match-1',
  gameId: 'cs2',
  mapId: 'inferno',
  tag: 'Ace',
  kinds: ['ace'],
  title: 'AK-47 ace',
  round: 12,
  weapon: 'AK-47',
  kills: 5,
  durationSec: 21,
  picture: picture('v-ace'),
  video: video('v-ace'),
  best: true,
}
const LIBRARY: WireLibrary = {
  matches: [
    {
      id: 'match-1',
      gameId: 'cs2',
      mapId: 'inferno',
      sourceId: 'premier',
      playedOn: '2026-12-20T19:30:00.000Z',
      score: { us: 13, them: 7 },
      stats: { kills: 24, deaths: 12 },
      playIds: ['v-ace'],
      montage: { id: 'v-montage', matchId: 'match-1', durationSec: 35, playIds: ['v-ace'], posted: false, picture: picture('v-montage'), video: video('v-montage') },
      isNew: true,
      picture: picture('v-ace'),
    },
  ],
  plays: { 'v-ace': ACE },
}

const CREATOR: Creator = { id: 'zyr0', name: 'zyr0', followers: 12, following: false }
const CLIP: Clip = {
  id: 'v-other',
  kind: 'clip',
  title: 'Deagle 4K',
  creator: CREATOR,
  gameId: 'cs2',
  mapId: 'nuke',
  views: 1200,
  rep: 30,
  durationSec: 14,
  picture: picture('v-other'),
  video: video('v-other'),
  postedAt: '2026-12-22T09:00:00.000Z',
}

const demo = (id: string, fileName: string, status: DemoStatus): Demo => ({ id, fileName, sizeBytes: 200_000_000, addedAt: '2026-12-22T10:00:00.000Z', status })

function serverFor(session: Session | null, routes: Readonly<Record<string, unknown>> = {}) {
  return new PretendServer({
    'GET /api/session': session,
    'GET /api/community': EMPTY_FEED,
    'GET /api/library': EMPTY_LIBRARY,
    'GET /api/demos': [],
    ...routes,
  })
}

describe('the live site', () => {
  it('offers only what the server has, with nothing left of the sample', async () => {
    const { user, router } = await renderLive('/community', serverFor(PLAYER))
    await findHeading('Community')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Community', 'My plays', 'Stats'])
    expect(screen.queryByText(/sample content/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'lenqj, account' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Your page', 'Sharing', 'Sign out'])

    await router.navigate('/studio')
    await findHeading('Nothing here.')
  })

  it('has tabs only where there is more than one page', async () => {
    const { router } = await renderLive('/community', serverFor(PLAYER))
    const tabs = await screen.findByRole('navigation', { name: 'Community' }, T)
    expect(within(tabs).getAllByRole('link').map((link) => link.textContent)).toEqual(['Discover', 'Top this week'])
    await router.navigate('/stats')
    expect(await screen.findByText(/^Your stats/, undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Stats' })).not.toBeInTheDocument()
  })

  it('has a homepage that stands before anyone posted', async () => {
    await renderLive('/', serverFor(null))
    await findHeading('Upload a demo. Get your best plays.')
    expect(screen.getByText('Made for CS2. Sign in with Steam to start.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'No clips yet.' }, T)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Go to My plays' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Montages' })[0]).toHaveAttribute('href', '/#videos')
  })

  it('says it cannot connect when nobody tells who is here, and carries on once somebody does', async () => {
    const server = serverFor(PLAYER, { 'GET /api/session': GONE })
    const { user, location } = await renderLive('/plays', server)
    await findHeading('Can’t connect.')
    expect(location().pathname).toBe('/plays')
    server.on('GET /api/session', PLAYER)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await findHeading('My plays')
  })

  it('says it when Steam did not sign the player in', async () => {
    await renderLive('/sign-in?failed=steam&next=%2Fplays', serverFor(null))
    await findHeading('Sign in')
    expect(screen.getByRole('alert')).toHaveTextContent('Steam didn’t sign you in. Try again.')
    expect(screen.getAllByRole('button').filter((button) => button.textContent?.startsWith('Sign in with'))).toHaveLength(1)
  })

  it('stays on the page and says so when signing out does not go through', async () => {
    const server = serverFor(PLAYER, { 'DELETE /api/session': GONE })
    const { user, location } = await renderLive('/sign-out', server)
    await findHeading('You’re still signed in.')
    server.on('DELETE /api/session', () => void server.on('GET /api/session', null))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await findHeading('Upload a demo. Get your best plays.')
    expect(location().pathname).toBe('/')
  })

  it('follows a demo from line to plays, on the server’s word alone', async () => {
    const server = serverFor(PLAYER, { 'GET /api/demos': [demo('d1', 'mirage.dem', { kind: 'waiting', ahead: 1 })] })
    await renderLive('/plays', server)
    expect(await screen.findByText('1 demo ahead', undefined, T)).toBeInTheDocument()
    expect(screen.getByText('You can close this page. Your plays will be here.')).toBeInTheDocument()

    server.on('GET /api/demos', [demo('d1', 'mirage.dem', { kind: 'finding' })])
    server.tell('demos')
    expect(await screen.findByText('Finding your plays')).toBeInTheDocument()

    const match = { gameId: 'cs2', mapId: 'inferno', sourceId: 'premier', score: { us: 13, them: 7 } }
    server.on('GET /api/demos', [{ ...demo('d1', 'mirage.dem', { kind: 'cutting', play: 2, plays: 7 }), match }])
    server.tell('demos')
    expect(await screen.findByRole('progressbar', { name: 'Cutting your plays' })).toHaveAttribute('aria-valuetext', '2 of 7')
    expect(screen.getByText('Inferno 13–7')).toBeInTheDocument()
    expect(screen.queryByText('mirage.dem')).not.toBeInTheDocument()

    server.on('GET /api/demos', []).on('GET /api/library', LIBRARY)
    const asked = server.times('GET /api/library')
    server.tell('demos', 'library')
    server.tell('library')
    expect(await screen.findByText('Your play, ready to share.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /In progress/ })).not.toBeInTheDocument()
    expect(screen.getByText('Round 12')).toBeInTheDocument()
    // Told twice, and shown in two places, but asked for once.
    expect(server.times('GET /api/library')).toBe(asked + 1)
  })

  it('says what makes a play when a match has none, and what needs the player when nothing moves', async () => {
    const match = LIBRARY.matches[0]
    if (!match) throw new Error('The library is empty.')
    const server = serverFor(PLAYER, {
      'GET /api/library': { matches: [{ ...match, playIds: [], montage: undefined }], plays: {} },
      'GET /api/demos': [demo('d1', 'mirage.dem', { kind: 'failed' })],
    })
    const { user } = await renderLive('/plays', server)
    expect(await screen.findByText('No plays in this one. A play is 3 kills in a round or a won clutch.', undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Plays' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Needs you/ })).toBeInTheDocument()
    expect(screen.queryByText('You can close this page. Your plays will be here.')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'All plays' }))
    expect(await screen.findByText('Your plays show up here.')).toBeInTheDocument()
  })

  it('posts a play from the viewer, and knows it when the play is opened again', async () => {
    const posted = { on: false }
    const server = serverFor(PLAYER, { 'GET /api/library': LIBRARY })
    server.on('GET /api/videos/v-ace/post', () => ({ ...posted }))
    server.on('PUT /api/videos/v-ace/post', ({ body }: Asked) => {
      posted.on = (body as { on: boolean }).on
      return undefined
    })
    const { user } = await renderLive('/plays', server)
    await user.click(await screen.findByRole('button', { name: /^Watch AK-47 ace/ }, T))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Post to community' }))
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Posted' })).toBeInTheDocument()
    await waitFor(() => expect(posted.on).toBe(true))

    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: /^Watch AK-47 ace/ }))
    expect(await within(screen.getByRole('dialog')).findByRole('button', { name: 'Posted' })).toBeInTheDocument()
  })

  it('starts uploads in the order they were picked, and says why one was refused', async () => {
    const server = serverFor(PLAYER)
    server.on('POST /api/demos', ({ body }: Asked) => {
      const { fileName } = body as { fileName: string }
      return fileName === 'huge.dem' ? new No(413, 'demo-too-big', { maxBytes: 1_500_000_000 }) : { demo: demo(fileName, fileName, { kind: 'waiting', ahead: 0 }), received: 1 }
    })
    const { user, container } = await renderLive('/community', server)
    await findHeading('Community')
    const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('The upload input is missing.')
    await user.upload(input, ['one.dem', 'huge.dem', 'two.dem'].map((name) => new File(['demo'], name)))
    await findHeading('My plays')
    expect(await screen.findByText('Demos can be up to 1.5 GB.')).toBeInTheDocument()
    const started = server.asked.filter((one) => one.route === 'POST /api/demos').map((one) => (one.body as { fileName: string }).fileName)
    expect(started).toEqual(['one.dem', 'huge.dem', 'two.dem'])
  })

  it('shows what did not load, and loads it again when asked', async () => {
    const server = serverFor(PLAYER, { 'GET /api/library': new No(500, 'broken') })
    const { user } = await renderLive('/plays', server)
    expect(await screen.findByText('Your plays didn’t load.', undefined, T)).toBeInTheDocument()
    server.on('GET /api/library', LIBRARY)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Round 12')).toBeInTheDocument()
  })

  it('tells a page that did not load from one that is not there', async () => {
    const server = serverFor(PLAYER, { 'GET /api/library': new No(500, 'broken') })
    const { user, router } = await renderLive('/stats/matches/match-9', server)
    await findHeading('This page didn’t load.')
    server.on('GET /api/library', LIBRARY)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await findHeading('Nothing here.')
    expect(screen.getByRole('link', { name: 'Go to Stats' })).toBeInTheDocument()

    server.on('GET /api/social/week', new No(500, 'broken'))
    await router.navigate('/community/top')
    expect(await screen.findByText('This week’s clips didn’t load.', undefined, T)).toBeInTheDocument()
  })

  it('shows that something is on its way, on any page, until it is there', async () => {
    const asking: ((library: WireLibrary) => void)[] = []
    const server = serverFor(PLAYER, { 'GET /api/library': () => new Promise<WireLibrary>((resolve) => asking.push(resolve)) })
    await renderLive('/plays', server)
    await findHeading('My plays')
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeInTheDocument()
    server.on('GET /api/library', LIBRARY)
    asking.forEach((answer) => answer(LIBRARY))
    expect(await screen.findByText('Round 12')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('progressbar', { name: 'Loading' })).not.toBeInTheDocument())
  })

  it('has one thing to do before the first demo, in My plays and in Stats', async () => {
    const server = serverFor(PLAYER)
    const { router } = await renderLive('/plays', server)
    await findHeading('Drop your first CS2 demo here', 2)
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose a file' })).toBeInTheDocument()

    // The first one is on its way: the zone steps back for it.
    server.on('GET /api/demos', [demo('d1', 'mirage.dem', { kind: 'finding' })])
    server.tell('demos')
    expect(await screen.findByText('Finding your plays')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Drop your first CS2 demo here' })).not.toBeInTheDocument()
    expect(screen.getByText('Drop a CS2 demo here')).toBeInTheDocument()

    await router.navigate('/stats')
    expect(await screen.findByText('Your stats come with it.', undefined, T)).toBeInTheDocument()
  })

  it('goes to sign in when the session ended somewhere else', async () => {
    const server = serverFor(PLAYER, { 'GET /api/library': LIBRARY })
    const { location } = await renderLive('/plays', server)
    await screen.findByText('Round 12', undefined, T)
    expect(server.listeners).toBe(1)
    server.on('GET /api/session', null).on('GET /api/library', new No(401, 'sign-in')).on('GET /api/demos', new No(401, 'sign-in'))
    server.tell('library')
    await findHeading('Sign in')
    expect(location().search).toBe('?next=%2Fplays')
    expect(server.listeners).toBe(0)
  })

  it('plays the file itself, and shares it as a link that can be taken back', async () => {
    let posted = false
    const server = serverFor(PLAYER, {
      'GET /api/library': LIBRARY,
      'GET /api/videos/v-ace/post': () => ({ on: posted }),
      'PUT /api/videos/v-ace/post': ({ body }: Asked) => void (posted = (body as { on: boolean }).on),
    })
    const { user } = await renderLive('/plays', server)
    await user.click(await screen.findByRole('button', { name: /^Watch AK-47 ace/ }, T))
    const viewer = await screen.findByRole('dialog', { name: 'AK-47 ace' })
    expect(viewer.querySelector('video')?.src).toContain('/media/v-ace/wide.mp4')
    expect(within(viewer).queryByRole('link', { name: 'Edit video' })).not.toBeInTheDocument()

    await user.click(await within(viewer).findByRole('button', { name: 'Share' }, T))
    const panel = within(viewer).getByRole('dialog', { name: 'Share' })
    // One way to share, so nothing to choose; and no other sites to post to yet.
    expect(within(panel).queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(within(panel).queryByText('Post to')).not.toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Copy link' })).toHaveFocus()
    expect(await within(panel).findByText('Copying the link posts it to the community.')).toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Copy link' }))
    await user.click(await within(panel).findByRole('button', { name: 'Make private' }, T))
    expect(await within(panel).findByText('Copying the link posts it to the community.')).toBeInTheDocument()
    expect(posted).toBe(false)
    expect(within(viewer).getByRole('dialog', { name: 'Share' })).toBeInTheDocument()
  })

  it('puts back what the server did not take, and says why', async () => {
    const server = serverFor(PLAYER, {
      'GET /api/community': { ...EMPTY_FEED, trending: [CLIP], creators: [CREATOR] },
      'PUT /api/creators/zyr0/follow': new No(429, 'too-fast'),
    })
    const { user } = await renderLive('/community', server)
    await user.click(await screen.findByRole('button', { name: 'Follow zyr0' }, T))
    expect(await screen.findByText('That’s too many at once. Try again in a minute.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Follow zyr0' })).toHaveAttribute('aria-pressed', 'false'))
  })

  it('counts a view once, when someone else’s clip runs', async () => {
    const server = serverFor(PLAYER, { 'GET /api/community': { ...EMPTY_FEED, trending: [CLIP] }, 'POST /api/videos/v-other/view': undefined })
    const { user } = await renderLive('/community', server)
    await user.click(await screen.findByRole('button', { name: /^Watch Deagle 4K/ }, T))
    const viewer = await screen.findByRole('dialog', { name: 'Deagle 4K' })
    await user.click(within(viewer).getByRole('button', { name: 'Pause' }))
    await user.click(within(viewer).getByRole('button', { name: 'Play' }))
    expect(server.times('POST /api/videos/v-other/view')).toBe(1)
  })
})
