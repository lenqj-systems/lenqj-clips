import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createSampleAdapter } from '../../data/sample/sampleAdapter'
import { renderApp } from '../../test/renderApp'

const T = { timeout: 5000 }

/** The links' codes, as a signed-in player would copy them: mihu's plays of the Inferno demo, d4n's invite. */
async function codes() {
  const adapter = createSampleAdapter({ paused: true, storage: null, signedIn: true })
  const demo = await adapter.teammates.getMatchTeam('vtg')
  const team = await adapter.team.getTeam()
  const claim = demo?.mates.find((mate) => mate.name === 'mihu')?.claimCode
  const invite = team?.members.find((member) => member.name === 'd4n')?.inviteCode
  if (!claim || !invite) throw new Error('The sample has no links to open.')
  return { claim, invite }
}

describe('team', () => {
  it('shows the teammates of the newest demo in My plays, and their plays stay theirs', async () => {
    const { user } = renderApp('/plays', { signedIn: true })
    const block = await screen.findByRole('region', { name: 'Your team' }, T)

    expect(within(block).getByText('Has them')).toBeInTheDocument()
    expect(within(block).getByText('No plays')).toBeInTheDocument()
    expect(within(block).getByText('Post it once mihu and kapa have theirs')).toBeInTheDocument()
    expect(within(block).getByRole('button', { name: 'Post to community' })).toBeDisabled()

    await user.click(within(block).getByRole('button', { name: 'Copy mihu’s link' }))
    expect(await within(block).findByRole('button', { name: 'mihu’s link copied' }, T)).toHaveTextContent('Link copied')

    // A teammate's play opens in the viewer, where it can only be shared with them.
    await user.click(within(block).getByRole('button', { name: /^Watch mihu’s \d plays$/ }))
    const viewer = await screen.findByRole('dialog', undefined, T)
    expect(await within(viewer).findByText('Private until mihu posts it', undefined, T)).toBeInTheDocument()
    expect(within(viewer).getByRole('button', { name: 'Copy mihu’s link' })).toBeInTheDocument()
    expect(within(viewer).queryByRole('button', { name: 'Post to community' })).not.toBeInTheDocument()
  })

  it('gives a teammate their plays from someone else’s demo once they sign in', async () => {
    const { claim } = await codes()
    const { user } = renderApp(`/claim/${claim}`)

    expect(await screen.findByRole('heading', { name: 'mihu, you have 3 plays' }, T)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 }).nextSibling).toHaveTextContent('From frostbyte’s demo of Inferno 13–7, 5 Dec')
    await waitFor(() => expect(document.title).toBe('mihu’s plays – LENQJ'))
    expect(screen.getAllByRole('button', { name: /^Watch / })).toHaveLength(3)

    await user.click(screen.getByRole('button', { name: 'Sign in with Steam' }))
    expect(await screen.findByRole('heading', { name: 'They’re yours, mihu' }, T)).toBeInTheDocument()
    expect(screen.getByText((_, node) => node?.tagName === 'P' && /^3 plays and a \d+:\d\d montage, now in My plays$/.test(node.textContent ?? ''))).toBeInTheDocument()
    expect(screen.getByText('Private until you post')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Post to community' }))
    expect(await screen.findByText('Anyone can watch it', undefined, T)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open My plays' })).toHaveAttribute('href', '/plays')
  })

  it('says when a link does not work', async () => {
    renderApp('/claim/nothing')
    expect(await screen.findByRole('heading', { name: 'This link doesn’t work' }, T)).toBeInTheDocument()
    expect(screen.getByText('Ask your teammate for a new one')).toBeInTheDocument()
  })

  it('lets an invited player join the team', async () => {
    const { invite } = await codes()
    const { user } = renderApp(`/team/join/${invite}`)

    expect(await screen.findByRole('heading', { name: 'd4n, join Late Round' }, T)).toBeInTheDocument()
    expect(screen.getByText(/are in/)).toBeInTheDocument()
    expect(screen.getByText('Your plays go into the team’s montages')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign in with FACEIT' }))
    expect(await screen.findByRole('heading', { name: 'You’re in, d4n' }, T)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the team page' })).toHaveAttribute('href', '/team')
  })

  it('makes a team from a name and at least two players, then hands out the links', async () => {
    const { user, location } = renderApp('/team/new', { signedIn: true, team: 'none' })
    expect(await screen.findByRole('heading', { name: 'Make a team' }, T)).toBeInTheDocument()

    const make = screen.getByRole('button', { name: 'Make the team' })
    expect(make).toBeDisabled()
    expect(screen.getByText('Add a name')).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Night Shift')
    expect(screen.getByRole('textbox', { name: 'Tag' })).toHaveValue('NGS')
    expect(make).toBeEnabled()

    for (const name of ['zyr0', 'mihu', 'kapa']) await user.click(screen.getByRole('checkbox', { name: new RegExp(`^${name}`) }))
    expect(screen.getByText('Pick at least two players')).toBeInTheDocument()
    expect(make).toBeDisabled()
    for (const name of ['zyr0', 'mihu']) await user.click(screen.getByRole('checkbox', { name: new RegExp(`^${name}`) }))

    await user.click(make)
    expect(await screen.findByRole('heading', { name: 'Night Shift is ready' }, T)).toBeInTheDocument()
    expect(screen.getByText('Send the link to the others')).toBeInTheDocument()
    expect(screen.getByText('Invite sent')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy d4n’s link' }))
    expect(await screen.findByRole('button', { name: 'd4n’s link copied' }, T)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Open the team page' }))
    expect(location().pathname).toBe('/team')
    expect(await screen.findByRole('heading', { name: 'Night Shift' }, T)).toBeInTheDocument()
  })

  it('makes the next team once this one is left', async () => {
    renderApp('/team/new', { signedIn: true })
    expect(await screen.findByRole('heading', { name: 'You’re in Late Round' }, T)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to your team' })).toHaveAttribute('href', '/team')
    expect(screen.queryByRole('button', { name: 'Make the team' })).not.toBeInTheDocument()
  })

  it('asks before a player goes, and does what was asked', async () => {
    const { user } = renderApp('/team', { signedIn: true })
    const players = await screen.findByRole('region', { name: 'Players' }, T)
    const rows = () => within(players).getAllByRole('listitem').map((row) => row.textContent)
    expect(rows()).toHaveLength(5)

    await user.click(within(players).getByRole('button', { name: 'Edit the players' }))
    await user.click(within(players).getByRole('button', { name: 'Remove d4n' }))
    expect(within(players).getByText('Remove d4n?')).toBeInTheDocument()
    expect(within(players).getByText('Their link stops working')).toBeInTheDocument()
    await user.click(within(players).getByRole('button', { name: 'Keep' }))
    expect(rows()).toHaveLength(5)

    await user.click(within(players).getByRole('button', { name: 'Remove d4n' }))
    await user.click(within(players).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(rows()).toHaveLength(4))
    expect(rows().join()).not.toContain('d4n')

    await user.click(within(players).getByRole('button', { name: 'Leave Late Round' }))
    expect(within(players).getByText('Leave Late Round?')).toBeInTheDocument()
    expect(within(players).getByText('The montages you made go with you')).toBeInTheDocument()
    await user.click(within(players).getByRole('button', { name: 'Leave' }))
    expect(await screen.findByRole('heading', { name: 'No team yet' }, T)).toBeInTheDocument()
    expect(screen.getByText('You left Late Round')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a team' })).toHaveAttribute('href', '/team/new')
  })

  it('shows a player the invite that waits for them, wherever they are', async () => {
    const { user } = renderApp('/community', { signedIn: true, team: 'invited' })
    const [link] = await screen.findAllByRole('link', { name: /^Team.*1 invite/ }, T)
    if (!link) throw new Error('There is no way to the team.')
    await user.click(link)

    expect(await screen.findByRole('heading', { name: 'frostbyte, join Late Round' }, T)).toBeInTheDocument()
    expect(screen.getByText(/^zyr0 is in/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make your own team' })).toHaveAttribute('href', '/team/new')
    await user.click(screen.getByRole('button', { name: 'Join the team' }))
    expect(await screen.findByRole('heading', { name: 'Late Round' }, T)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /1 invite/ })).not.toBeInTheDocument()
  })

  it('takes a no for an answer', async () => {
    const { user, location } = renderApp('/team', { signedIn: true, team: 'invited' })
    await user.click(await screen.findByRole('button', { name: 'Decline' }, T))
    expect(await screen.findByText('Invite declined', undefined, T)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'No team yet' }, T)).toBeInTheDocument()
    expect(location().pathname).toBe('/team')
    expect(screen.queryByRole('link', { name: /1 invite/ })).not.toBeInTheDocument()
  })

  it('makes a montage from a team match', async () => {
    const { user } = renderApp('/team', { signedIn: true, paused: false, tickMs: 30 })
    expect(await screen.findByRole('heading', { name: 'Late Round' }, T)).toBeInTheDocument()

    const rows = within(screen.getByRole('region', { name: 'Matches' })).getAllByRole('link')
    const first = rows[0]
    if (!first) throw new Error('The team has no matches.')
    await user.click(first)

    await user.click(await screen.findByRole('button', { name: 'Make the montage' }, T))
    // It is there after a moment, named after its match. liveTeam.test.tsx follows it step by step.
    expect(await screen.findByRole('button', { name: 'Download' }, T)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Watch Inferno 13–7, 9 plays, / })).toBeInTheDocument()
  })

  it('filters the team’s stats by where the matches were played', async () => {
    const { user, location } = renderApp('/team/stats', { signedIn: true })
    const scrims = await screen.findByRole('button', { name: /^Scrims/ }, T)
    await user.click(scrims)
    expect(scrims).toHaveAttribute('aria-pressed', 'true')
    expect(location().search).toBe('?source=scrim')
    expect(screen.getByRole('table')).toBeInTheDocument()
  })
})
