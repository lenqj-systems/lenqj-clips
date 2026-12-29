import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { pathTo, signedInHome } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { usePageTitle } from '../../../app/usePageTitle'
import { useAdapter } from '../../../data/hooks'
import { count, known } from '../../../domain/format'
import { mapName, matchFacts, matchTitle } from '../../../domain/library'
import { recordText } from '../../../domain/outcome'
import type { Invite } from '../../../domain/team'
import { names, type TeamPlay } from '../../../domain/teammates'
import { Missing } from '../../../parts/Missing'
import { useFailed } from '../../../parts/useFailed'
import { Button, ButtonLink } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { useNotice } from '../../../ui/notice'
import { useKeepFocus } from '../../../ui/useKeepFocus'
import { usePhone } from '../../../ui/useMediaQuery'
import { useViewer } from '../../../viewer/context'
import { useInvite, useLinkSignIn, usePlayItem } from '../hooks'
import styles from '../LinkPage.module.css'
import { Crest } from './Crest'
import { Faces } from './Faces'
import { BrokenLink, LinkPlays, SignInButtons } from './LinkParts'

interface InviteViewProps {
  code: string
  /** What else the player can do, where the invite is not all there is to the page. */
  other?: ReactNode
}

/** A team's invite: who is in, how they do, and the player's own plays from the team's matches. */
export function InviteView({ code, other }: InviteViewProps) {
  const { data: invite, error, loading, retry } = useInvite(code)
  const [block, keepFocus] = useKeepFocus<HTMLDivElement>()
  usePageTitle(invite ? `Join ${invite.team.name}` : undefined)

  if (invite === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (invite === null) return <BrokenLink ask="Ask your team for a new one" />
  return (
    <div ref={block} tabIndex={-1} onClickCapture={keepFocus} className={styles.focus}>
      {invite.accepted ? <Joined invite={invite} /> : <Invited invite={invite} other={other} />}
    </div>
  )
}

interface PageProps {
  invite: Invite
  title: string
  /** The plays are for whoever is looking. */
  own?: boolean
  /** What it says under the title. */
  about: ReactNode
  /** What to do, under the plays on a phone. */
  children: ReactNode
}

/** The words on the left and the plays on the right; a phone has the plays between the words and the buttons. */
function Page({ invite, title, own = true, about, children }: PageProps) {
  const phone = usePhone()
  const viewer = useViewer()
  const toItem = usePlayItem()
  const matchOf = (play: TeamPlay) => invite.matches[play.matchId]
  const watch = (index: number) => {
    const items = invite.plays.map((play) => {
      const match = matchOf(play)
      return toItem(play, match ? matchFacts(match) : [mapName(play.gameId, play.mapId)], { kind: 'join', code: invite.code })
    })
    viewer.open(items, index)
  }
  /** Under a play's card: "Inferno 13–7" and "Round 17". */
  const facts = (play: TeamPlay) => {
    const match = matchOf(play)
    return known(match && matchTitle(match), `Round ${play.round}`)
  }
  const plays = (className: string | undefined) => (
    <LinkPlays
      plays={invite.plays}
      label={`${own ? 'Your' : `${invite.name}’s`} plays from the team’s matches`}
      own={own}
      facts={facts}
      onOpen={watch}
      className={className}
    />
  )

  return (
    <div className={cx('page', styles.page, invite.plays.length > 0 && styles.split)}>
      <div className={styles.text}>
        <Crest tag={invite.team.tag} size={phone ? 60 : 72} className={styles.crest} />
        <h1 className={cx('t-display', styles.title)}>{title}</h1>
        {about}
        {phone && plays(styles.playsBelow)}
        {children}
      </div>
      {!phone && plays(styles.playsWide)}
    </div>
  )
}

function Invited({ invite, other }: { invite: Invite; other: ReactNode }) {
  const phone = usePhone()
  const { session } = useSessionState()
  const { team, name, members, record } = invite
  const someoneElses = session !== null && invite.blocked === 'not-yours'
  const title = someoneElses ? `An invite for ${name}` : name ? `${name}, join ${team.name}` : `Join ${team.name}`

  return (
    <Page
      invite={invite}
      title={title}
      own={!someoneElses}
      about={
        <div className={styles.who}>
          <Faces people={members} size={phone ? 32 : 36} />
          <p className={styles.whoText}>
            {names(members.map((member) => member.name))} {members.length === 1 ? 'is' : 'are'} in
            {record.won + record.lost + record.drawn > 0 && (
              <>
                <br />
                {recordText(record)} in the last 30 days
              </>
            )}
          </p>
        </div>
      }
    >
      {session ? <Answer invite={invite} me={session.player.name} /> : <SignInToJoin code={invite.code} note="Your plays go into the team’s montages" />}
      {other}
    </Page>
  )
}

function SignInToJoin({ code, note }: { code: string; note?: string }) {
  const { team } = useAdapter()
  const { busy, signIn } = useLinkSignIn((provider) => team.signInToJoin(code, provider))
  return <SignInButtons busy={busy} onSignIn={signIn} note={note} />
}

/** What a signed-in player can do with it. */
function Answer({ invite, me }: { invite: Invite; me: string }) {
  switch (invite.blocked) {
    case undefined:
      return <JoinOrDecline invite={invite} />
    case 'not-yours':
      return (
        <>
          <p className={styles.line}>
            You’re signed in as {me}. Only {invite.name}’s own account can use it.
          </p>
          <SignInToJoin code={invite.code} />
        </>
      )
    case 'in-a-team':
      return (
        <Instead line="You’re in a team already. Leave it first to join this one." to={pathTo('team')}>
          Go to your team
        </Instead>
      )
    case 'team-full':
      return (
        <Instead line="The team is full. Ask them to make room for you." to={signedInHome()}>
          Go home
        </Instead>
      )
  }
}

/** Why there is no joining, and where to go instead. */
function Instead({ line, to, children }: { line: string; to: string | undefined; children: string }) {
  return (
    <>
      <p className={styles.line}>{line}</p>
      <div className={styles.buttons}>
        <ButtonLink to={to ?? '/'} variant="next">
          {children}
        </ButtonLink>
      </div>
    </>
  )
}

function JoinOrDecline({ invite }: { invite: Invite }) {
  const { team } = useAdapter()
  const notice = useNotice()
  const failed = useFailed()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  const answer = (send: Promise<void>, then?: () => void) => {
    setBusy(true)
    send
      .then(then)
      .catch(failed('That didn’t work. Try again.'))
      .finally(() => setBusy(false))
  }
  const decline = () =>
    answer(team.declineInvite(invite.code), () => {
      notice('Invite declined')
      // The invite is gone, and Back has no use for it either.
      void navigate(pathTo('team') ?? '/', { replace: true })
    })

  return (
    <>
      <div className={styles.buttons}>
        <Button variant="next" disabled={busy} onClick={() => answer(team.acceptInvite(invite.code))}>
          Join the team
        </Button>
        {/* The team's own link is for anyone, so there is nobody to say no for. */}
        {invite.name && (
          <Button disabled={busy} onClick={decline}>
            Decline
          </Button>
        )}
      </div>
      <p className={styles.note}>Your plays go into the team’s montages</p>
    </>
  )
}

function Joined({ invite }: { invite: Invite }) {
  return (
    <Page
      invite={invite}
      title={invite.name ? `You’re in, ${invite.name}` : 'You’re in'}
      about={
        <p className={styles.line}>
          {invite.playCount > 0 ? `${count(invite.playCount, 'play')} from team matches, now in My plays` : 'Team matches show up in My plays'}
        </p>
      }
    >
      <div className={styles.buttons}>
        <ButtonLink to={pathTo('team') ?? '/'} variant="next">
          Open the team page
        </ButtonLink>
        <ButtonLink to={pathTo('plays') ?? '/'}>Open My plays</ButtonLink>
      </div>
    </Page>
  )
}
