import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createSampleAdapter, type SampleAdapterOptions } from '../../data/sample/sampleAdapter'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }
const open = (path: string, options: SampleAdapterOptions = {}) => renderApp(path, { signedIn: true, ...options })

/** Reads the sample's ids without putting a second site on the page. */
async function sample() {
  const adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true })
  const [edits, library] = await Promise.all([adapter.studio.getEdits(), adapter.getLibrary()])
  adapter.dispose()
  const playId = Object.keys(library.plays)[0]
  const match = library.matches[0]
  if (!playId || !match) throw new Error('The sample needs plays and matches.')
  return { edits, playId, match, full: edits.filter((e) => !e.short), short: edits.find((e) => e.short) }
}

describe('studio', () => {
  it('lists the edits, the free videos left and the other parts of Studio', async () => {
    const { user, location } = open('/studio')
    expect(await screen.findByRole('heading', { name: 'Studio', level: 1 }, T)).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Studio – LENQJ'))
    const edits = await screen.findByRole('list', { name: 'Edits' }, T)
    expect(within(edits).getAllByRole('link')).toHaveLength(6)
    expect(await screen.findByText('2 of 3 free videos left this month', undefined, T)).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: 'Studio' })
    await user.click(within(nav).getByRole('link', { name: /From a match/ }))
    expect(location().search).toBe('?tab=match')
    expect(await screen.findByText('Pick any kills from one match. We cut them in order.', undefined, T)).toBeInTheDocument()
    const matches = screen.getByRole('list', { name: 'Matches' })
    expect(within(matches).getAllByRole('link')).toHaveLength(8)
  })

  it('makes an edit and offers the download', { timeout: 15000 }, async () => {
    const [edit] = (await sample()).full
    if (!edit) throw new Error('No full edit.')
    const { user, adapter } = open('/studio', { paused: false, tickMs: 40 })
    await user.click(await screen.findByRole('link', { name: new RegExp(`^${edit.name}, ready`) }, T))
    expect(await screen.findByRole('heading', { name: edit.name, level: 1 }, T)).toBeInTheDocument()
    const plays = screen.getByRole('complementary', { name: 'Your plays' })
    expect(within(plays).getAllByRole('listitem')).toHaveLength(edit.slots.length)
    expect(within(plays).getByRole('button', { name: /^Spot 1: / })).toHaveAttribute('aria-pressed', 'true')

    await user.click(await screen.findByRole('button', { name: 'Make this edit' }, T))
    expect(await screen.findByText('Your edit is ready', undefined, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument()
    expect((await adapter.plan.getPlan()).videosUsed).toBe(2)
  })

  it('says what a short edit misses and does not make it', async () => {
    const edit = (await sample()).short
    if (!edit?.short) throw new Error('No short edit.')
    open(`/studio/edits/${edit.id}`)
    const missing = edit.short.need - edit.short.have
    const button = await screen.findByRole('button', { name: `${missing} ${missing === 1 ? 'play' : 'plays'} short` }, T)
    expect(button).toBeDisabled()
    expect(screen.getAllByText('Nothing for this spot yet').length).toBeGreaterThan(0)
  })

  it('stops at the limit with Premium and a later date', async () => {
    const [a, b, c] = (await sample()).full
    if (!a || !b || !c) throw new Error('Three full edits needed.')
    const { user, adapter } = open(`/studio/edits/${c.id}`)
    await adapter.studio.makeVideo({ kind: 'edit', editId: a.id })
    await adapter.studio.makeVideo({ kind: 'edit', editId: b.id })

    const limit = await screen.findByRole('group', { name: 'No free videos left' }, T)
    expect(within(limit).getByRole('link', { name: 'Get Premium' })).toHaveAttribute('href', '/premium')
    await user.click(within(limit).getByRole('button', { name: /^Make it on 1.January$/ }))
    expect(await screen.findByText(/^Saved for 1.January$/, undefined, T)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByRole('group', { name: 'No free videos left' }, T)).toBeInTheDocument()
  })

  it('builds a montage from picked plays and goes on to its look', async () => {
    const { user, location } = open('/studio/montage')
    const plays = await screen.findByRole('list', { name: 'Plays' }, T)
    const next = () => screen.getByRole('button', { name: 'Next' })
    expect(next()).toBeDisabled()
    const [one, two] = within(plays).getAllByRole('button', { name: /^Add .* to your montage$/ })
    if (!one || !two) throw new Error('Two plays needed.')
    await user.click(one)
    await user.click(two)
    expect(await within(plays).findByRole('button', { name: /, number 2 in your montage$/ }, T)).toHaveAttribute('aria-pressed', 'true')
    const montage = screen.getByRole('list', { name: 'Your montage' })
    expect(within(montage).getAllByRole('listitem')).toHaveLength(2)

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Two for the road')

    await user.click(screen.getByRole('link', { name: 'Next' }))
    expect(location().pathname).toBe('/studio/setup')
    expect(location().search).toBe('?mix')
    expect(await screen.findByRole('heading', { name: 'Two for the road', level: 1 }, T)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Make the montage' }, T)).toBeInTheDocument()
  })

  it('has the montages made before, and another look for each', async () => {
    const { user, location } = open('/studio/montages')
    const list = await screen.findByRole('list', { name: 'Your montages' }, T)
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    await user.click(within(list).getByRole('button', { name: /^Watch Banana diaries, yours, 3 plays, / }))
    const viewer = await screen.findByRole('dialog', { name: 'Banana diaries' })
    await user.click(await within(viewer).findByRole('link', { name: 'Edit video' }, T))
    expect(location().pathname).toBe('/studio/setup')
    expect(await screen.findByRole('heading', { name: 'Banana diaries', level: 1 }, T)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Your montages' })).toHaveAttribute('href', '/studio/montages')
  })

  it('picks kills from a round and puts them in the cut', async () => {
    const { match } = await sample()
    const { user } = open(`/studio/matches/${match.id}`)
    const rounds = await screen.findByRole('group', { name: 'Rounds' }, T)
    const round = within(rounds)
      .getAllByRole('button')
      .find((button) => !button.hasAttribute('disabled'))
    if (!round) throw new Error('No round with kills.')
    await user.click(round)
    await user.click(await screen.findByRole('button', { name: 'Add all' }, T))
    const cut = await screen.findByRole('list', { name: 'Your cut' }, T)
    expect(within(cut).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeInTheDocument()
  })

  it('changes the style of a play’s video and keeps it for every video', async () => {
    const { playId } = await sample()
    const { user, location } = open(`/studio/setup?play=${playId}`)
    const styles = await screen.findByRole('radiogroup', { name: 'Style' }, T)
    await user.click(within(styles).getByRole('radio', { name: /^Cinematic/ }))
    expect(within(styles).getByRole('radio', { name: /^Cinematic/ })).toBeChecked()
    expect(await screen.findByRole('button', { name: 'Make the video' }, T)).toBeEnabled()

    const every = screen.getByRole('switch', { name: /Use for every video/ })
    await user.click(every)
    expect(every).toBeChecked()

    await user.click(screen.getByRole('button', { name: /^Fine-tune/ }))
    expect(await screen.findByRole('heading', { name: 'Fine-tune' }, T)).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /^Camera, sound and skins/ }))
    expect(location().pathname).toBe('/studio/setup/advanced')
    expect(location().search).toBe(`?play=${playId}`)
  })

  it('opens Studio from Edit video under a play in the viewer', async () => {
    const { playId } = await sample()
    const { user, location } = open(`/studio/setup?play=${playId}`)
    await user.click(await screen.findByRole('button', { name: /^Watch / }, T))
    const dialog = await screen.findByRole('dialog', undefined, T)
    await user.click(await within(dialog).findByRole('link', { name: 'Edit video' }, T))
    expect(location().pathname).toBe('/studio/setup')
    expect(location().search).toBe(`?play=${playId}`)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('picks a skin for the loadout and puts the default back', async () => {
    const { user } = open('/studio/loadout')
    const row = await screen.findByRole('button', { name: 'AK-47 Redline' }, T)
    expect(row).toHaveAttribute('aria-expanded', 'false')
    await user.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    const [option] = within(screen.getByRole('group', { name: 'AK-47' }))
      .getAllByRole('button')
      .filter((item) => item.getAttribute('aria-pressed') === 'false')
    if (!option) throw new Error('No other skin.')
    const name = (option.textContent ?? '').trim()
    await user.click(option)
    expect(await screen.findByRole('button', { name: `AK-47 ${name}` }, T)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back to default' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Back to default' })).not.toBeInTheDocument())
  })
})
