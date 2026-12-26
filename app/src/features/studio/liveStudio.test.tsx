import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { WireLibrary } from '../../data/http/wire'
import type { MontageStatus, OwnMontage } from '../../domain/studio'
import type { Match, Play } from '../../domain/types'
import { ACE, LIBRARY, picture, PLAYER, serverFor, video } from '../../test/liveData'
import { GONE, No, type Asked, type PretendServer } from '../../test/pretendServer'
import { renderLive } from '../../test/renderLive'

const T = { timeout: 5000 }

const [inferno] = LIBRARY.matches
if (!inferno) throw new Error('The library is empty.')
const mirage: Match = { ...inferno, id: 'match-2', picture: picture('v-clutch'), mapId: 'mirage', score: { us: 14, them: 9 }, playIds: ['v-clutch', 'v-3k'], isNew: false }
const CLUTCH: Play = { ...ACE, id: 'v-clutch', matchId: 'match-2', mapId: 'mirage', tag: '1v3', kinds: ['clutch'], title: '1v3 clutch', kills: 3, durationSec: 24, best: false }
const THREE: Play = { ...CLUTCH, id: 'v-3k', tag: '3K', kinds: ['3k'], title: '3K with the MP9', durationSec: 11 }
const PLAYS: WireLibrary = { matches: [inferno, mirage], plays: { [ACE.id]: ACE, [CLUTCH.id]: CLUTCH, [THREE.id]: THREE } }

const LIST = 'GET /api/studio/montages'
const MAKE = 'POST /api/studio/montages'

const montage = (id: string, title: string, status: MontageStatus, playIds = ['v-ace', 'v-clutch']): OwnMontage => ({
  id,
  title,
  playIds,
  picture: picture(id),
  durationSec: 54,
  madeAt: '2026-12-22T09:00:00.000Z',
  status,
})
const out = (id: string, title: string, posted = false) => montage(id, title, { kind: 'ready', posted, video: video(id) })

/** The maker, with plays to pick from. */
const maker = (routes: Readonly<Record<string, unknown>> = {}, path = '/studio/montage') =>
  renderLive(path, serverFor(PLAYER, { 'GET /api/library': PLAYS, [LIST]: [], ...routes }))
/** The list, with these on it. */
const list = (montages: readonly OwnMontage[], routes: Readonly<Record<string, unknown>> = {}) => maker({ [LIST]: montages, ...routes }, '/studio/montages')

const pick = (title: string) => screen.findByRole('button', { name: `Add ${title} to your montage` }, T)
const picked = () => screen.queryAllByRole('list', { name: 'Your montage' }).flatMap((picks) => within(picks).getAllByRole('listitem').map((row) => row.textContent))
const makeIt = () => screen.getByRole('button', { name: 'Make the montage' })
const row = (title: string) => within(screen.getByRole('group', { name: title }))
const bodies = (server: PretendServer, route: string) => server.asked.filter((asked) => asked.route === route).map((asked) => asked.body)

describe('Studio on the live site', () => {
  it('is a new montage and the ones made before, with nothing the server cannot do', async () => {
    const { router, location } = await maker({}, '/studio')
    expect(await screen.findByRole('heading', { name: 'Studio', level: 1 }, T)).toBeInTheDocument()
    expect(location().pathname).toBe('/studio/montage')
    const tabs = screen.getByRole('navigation', { name: 'Studio' })
    expect(within(tabs).getAllByRole('link').map((link) => link.textContent)).toEqual(['New montage', 'Your montages'])
    await pick('AK-47 ace')
    expect(screen.queryByText('Music')).not.toBeInTheDocument()
    expect(screen.queryByText(/free videos?/)).not.toBeInTheDocument()

    for (const path of ['/studio/edits/redline', '/studio/setup?play=v-ace', '/studio/matches/match-1', '/studio/loadout']) {
      await router.navigate(path)
      expect(await screen.findByRole('heading', { name: 'Nothing here' }, T), path).toBeInTheDocument()
    }
  })

  it('puts the picked plays together in the player’s order, under their name', async () => {
    const made = montage('m-1', 'Friday night', { kind: 'waiting', ahead: 0 })
    const { user, server, location } = await maker({
      [MAKE]: () => {
        server.on(LIST, [made])
        return made
      },
    })
    await user.click(await pick('1v3 clutch'))
    expect(makeIt()).toBeDisabled()
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    await user.click(await pick('AK-47 ace'))
    expect(picked()).toEqual([expect.stringContaining('1v3 clutch'), expect.stringContaining('AK-47 ace')])
    expect(screen.getByRole('button', { name: 'AK-47 ace, number 2 in your montage' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('placeholder', 'Ace and 1v3 montage')
    // As long as it comes out, with the intro and the outro.
    expect(screen.getByText('0:54')).toBeInTheDocument()

    // At the top a play can only go down, so the focus moves on to that button.
    await user.click(screen.getByRole('button', { name: 'Move AK-47 ace up' }))
    await waitFor(() => expect(picked()).toEqual([expect.stringContaining('AK-47 ace'), expect.stringContaining('1v3 clutch')]))
    expect(screen.getByRole('button', { name: 'Move AK-47 ace up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move AK-47 ace down' })).toHaveFocus()

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Friday night')
    await user.click(makeIt())
    expect(await screen.findByText('Next in line', undefined, T)).toBeInTheDocument()
    expect(location().pathname).toBe('/studio/montages')
    expect(bodies(server, MAKE)).toEqual([{ playIds: ['v-ace', 'v-clutch'], title: 'Friday night' }])

    // The next one starts empty.
    await user.click(screen.getByRole('link', { name: /^New montage/ }))
    await pick('AK-47 ace')
    expect(picked()).toEqual([])
  })

  it('keeps the picks until the montage is made, whatever happens to the page', async () => {
    const first = await maker()
    await first.user.click(await pick('3K with the MP9'))
    await first.user.click(await pick('AK-47 ace'))
    await first.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Two{Enter}')
    first.unmount()

    const { user } = await maker({ [MAKE]: new No(429, 'too-many-montages', { limit: 3 }) })
    await screen.findByRole('list', { name: 'Your montage' }, T)
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Two')
    await user.click(makeIt())
    expect(await screen.findByText('3 montages at a time. Make more when one is done.')).toBeInTheDocument()
    expect(picked()).toHaveLength(2)
    expect(makeIt()).toBeEnabled()

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    await waitFor(() => expect(picked()).toEqual([]))
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('forgets a pick that is no longer in the library', async () => {
    window.localStorage.setItem('lenqj.montage.lenqj', JSON.stringify({ playIds: ['v-ace', 'gone', 'v-3k'], title: '' }))
    const { user, server } = await maker({ [MAKE]: montage('m-1', 'Ace and 3K montage', { kind: 'making' }) })
    await screen.findByRole('list', { name: 'Your montage' }, T)
    expect(picked()).toHaveLength(2)
    await user.click(makeIt())
    await waitFor(() => expect(bodies(server, MAKE)).toEqual([{ playIds: ['v-ace', 'v-3k'] }]))
  })

  it('starts with a demo where there are no plays yet', async () => {
    await renderLive('/studio/montage', serverFor(PLAYER, { [LIST]: [] }))
    expect(await screen.findByText('We cut your plays, you put them together', undefined, T)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Make the montage' })).not.toBeInTheDocument()
  })
})

describe('the player’s montages on the live site', () => {
  it('show how far they are, then can be watched, kept and posted', async () => {
    const { user, server } = await list([montage('m-1', 'Friday night', { kind: 'waiting', ahead: 1 })])
    expect(await screen.findByRole('heading', { name: /^In progress/ }, T)).toBeInTheDocument()
    expect(screen.getByText('1 montage ahead')).toBeInTheDocument()

    server.on(LIST, [montage('m-1', 'Friday night', { kind: 'making' })])
    server.tell('studio')
    expect(await screen.findByRole('progressbar', { name: 'Making your montage' })).toBeInTheDocument()

    server.on(LIST, [out('m-1', 'Friday night')])
    server.tell('studio')
    const rows = await screen.findByRole('list', { name: 'Your montages' })
    expect(screen.queryByRole('heading', { name: /^In progress/ })).not.toBeInTheDocument()
    await user.click(within(rows).getByRole('button', { name: /^Watch Friday night, yours, 2 plays/ }))
    const viewer = await screen.findByRole('dialog', { name: 'Friday night' })
    expect(viewer.querySelector('video')?.src).toContain('/media/m-1/wide.mp4')
    await user.click(within(viewer).getByRole('button', { name: 'Close' }))

    server.on('PUT /api/videos/m-1/post', ({ body }: Asked) => {
      server.on(LIST, [out('m-1', 'Friday night', (body as { on: boolean }).on)])
      return undefined
    })
    await user.click(row('Friday night').getByRole('button', { name: 'Post to community' }))
    expect(await row('Friday night').findByRole('button', { name: 'Posted' })).toHaveAttribute('aria-pressed', 'true')
    expect(bodies(server, 'PUT /api/videos/m-1/post')).toEqual([{ on: true }])
  })

  it('give the picks back when one is cancelled', async () => {
    const { user, server, location } = await list([montage('m-1', 'Friday night', { kind: 'waiting', ahead: 0 }, ['v-3k', 'v-ace'])], {
      'DELETE /api/studio/montages/m-1': () => {
        server.on(LIST, [])
        return undefined
      },
    })
    await user.click(await screen.findByRole('button', { name: 'Cancel Friday night' }, T))
    expect(await screen.findByText('Your picks are back in New montage')).toBeInTheDocument()
    await user.click(await screen.findByRole('link', { name: 'Make a montage' }))
    expect(location().pathname).toBe('/studio/montage')
    await screen.findByRole('list', { name: 'Your montage' }, T)
    expect(picked()).toEqual([expect.stringContaining('3K with the MP9'), expect.stringContaining('AK-47 ace')])
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Friday night')
  })

  it('try a broken one again, or take it off the list', async () => {
    const broken = montage('m-1', 'Friday night', { kind: 'failed' })
    const { user, server } = await list([broken], {
      'POST /api/studio/montages/m-1/retry': GONE,
      'DELETE /api/studio/montages/m-1': () => {
        server.on(LIST, [])
        return undefined
      },
    })
    expect(await screen.findByRole('heading', { name: /^Needs you/ }, T)).toBeInTheDocument()
    expect(screen.queryByText(/You can close this page/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try Friday night again' }))
    expect(await screen.findByText('Can’t connect right now. Try again in a moment.')).toBeInTheDocument()

    server.on('POST /api/studio/montages/m-1/retry', () => {
      server.on(LIST, [montage('m-1', 'Friday night', { kind: 'waiting', ahead: 0 })])
      return undefined
    })
    await user.click(screen.getByRole('button', { name: 'Try Friday night again' }))
    expect(await screen.findByText('Next in line')).toBeInTheDocument()

    server.on(LIST, [broken])
    server.tell('studio')
    await user.click(await screen.findByRole('button', { name: 'Remove Friday night' }))
    expect(await screen.findByText('Your montages show up here')).toBeInTheDocument()
  })

  it('ask before one is deleted, and say when it leaves the community', async () => {
    const { user, server } = await list([out('m-2', 'Clutches', true), out('m-1', 'Friday night')], {
      'DELETE /api/studio/montages/m-2': () => {
        server.on(LIST, [out('m-1', 'Friday night')])
        return undefined
      },
    })
    await screen.findByRole('list', { name: 'Your montages' }, T)
    const askToDelete = async (title: string) => {
      await user.click(row(title).getByRole('button', { name: 'More' }))
      await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
      return screen.findByRole('group', { name: 'Delete this montage?' })
    }
    const about = await askToDelete('Friday night')
    expect(within(about).queryByText('It leaves the community too')).not.toBeInTheDocument()
    await user.click(within(about).getByRole('button', { name: 'Keep it' }))
    expect(row('Friday night').getByRole('button', { name: 'More' })).toBeInTheDocument()

    const question = await askToDelete('Clutches')
    expect(within(question).getByText('It leaves the community too')).toBeInTheDocument()
    expect(server.times('DELETE /api/studio/montages/m-2')).toBe(0)
    await user.click(within(question).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByText('Clutches')).not.toBeInTheDocument())
    expect(row('Friday night').getByRole('button', { name: 'Download' })).toBeInTheDocument()
  })

  it('make a copy to change, but not over picks without asking', async () => {
    window.localStorage.setItem('lenqj.montage.lenqj', JSON.stringify({ playIds: ['v-3k'], title: '' }))
    const { user, location } = await list([out('m-1', 'Friday night')])
    await screen.findByRole('list', { name: 'Your montages' }, T)
    const askToCopy = async () => {
      await user.click(row('Friday night').getByRole('button', { name: 'More' }))
      await user.click(await screen.findByRole('menuitem', { name: 'Edit a copy' }))
      return screen.findByRole('group', { name: 'Replace your picks?' })
    }
    await user.click(within(await askToCopy()).getByRole('button', { name: 'Keep them' }))
    expect(location().pathname).toBe('/studio/montages')

    await user.click(within(await askToCopy()).getByRole('button', { name: 'Replace' }))
    await waitFor(() => expect(location().pathname).toBe('/studio/montage'))
    await screen.findByRole('list', { name: 'Your montage' }, T)
    expect(picked()).toEqual([expect.stringContaining('AK-47 ace'), expect.stringContaining('1v3 clutch')])
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Friday night')
  })

  it('say so when they do not load', async () => {
    const { user, server } = await list([], { [LIST]: new No(500, 'broken') })
    const alert = await screen.findByRole('alert', undefined, T)
    expect(alert).toHaveTextContent('Your montages')
    server.on(LIST, [out('m-1', 'Friday night')])
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('list', { name: 'Your montages' }, T)).toBeInTheDocument()
  })
})
