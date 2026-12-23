import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { useAdapter } from '../../data/hooks'
import { count, known, score } from '../../domain/format'
import { mapName, matchFacts, matchTitle } from '../../domain/library'
import { names, type Invite, type TeamPlay } from '../../domain/team'
import { ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { useInvite, useLinkSignIn } from './hooks'
import { watchPlayItem } from './items'
import styles from './LinkPage.module.css'
import { Crest } from './parts/Crest'
import { Faces } from './parts/Faces'
import { BrokenLink, LinkPlays, SignInButtons } from './parts/LinkParts'

/** A team's invite: who is in, how they do, and the player's own plays from the team's matches. */
export default function TeamJoinPage() {
  const { code = '' } = useParams()
  const { data: invite, error } = useInvite(code)
  usePageTitle(invite ? `Join ${invite.team.name}` : undefined)

  if (invite === undefined) return error ? <BrokenLink ask="Ask your team for a new one." /> : null
  if (invite === null) return <BrokenLink ask="Ask your team for a new one." />
  return invite.accepted ? <Joined invite={invite} /> : <Invited invite={invite} />
}

function useWatch(invite: Invite) {
  const viewer = useViewer()
  const items = invite.plays.map((play) => {
    const match = invite.matches[play.matchId]
    return watchPlayItem(play, match ? matchFacts(match) : [mapName(play.gameId, play.mapId)], { kind: 'join', code: invite.code })
  })
  return (index: number) => viewer.open(items, index)
}

/** Under a play's card: "Inferno 13–7" and "Round 17". */
function playFacts(invite: Invite) {
  return (play: TeamPlay): string[] => {
    const match = invite.matches[play.matchId]
    return known(match && matchTitle(match), `Round ${play.round}`)
  }
}

function Invited({ invite }: { invite: Invite }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const watch = useWatch(invite)
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.acceptInvite(invite.code, provider))
  const members = invite.members.map((member) => member.name)
  const facts = playFacts(invite)

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <Crest tag={invite.team.tag} size={phone ? 60 : 72} className={styles.crest} />
        <h1 className={cx('t-display', styles.title)}>
          {invite.name ? `${invite.name}, join ${invite.team.name}.` : `Join ${invite.team.name}.`}
        </h1>
        <div className={styles.who}>
          <Faces people={invite.members} size={phone ? 32 : 36} />
          <p className={styles.whoText}>
            {names(members)} {members.length === 1 ? 'is' : 'are'} in.
            <br />
            <span className="num">
              {score(invite.record.won, invite.record.lost)} in the last 30 days.
            </span>
          </p>
        </div>
        {phone && <LinkPlays plays={invite.plays} label="Your plays from the team’s matches" facts={facts} onOpen={watch} className={styles.playsBelow} />}
        <SignInButtons busy={busy} onSignIn={signIn} note="Your plays go into the team’s montages." />
      </div>
      {!phone && <LinkPlays plays={invite.plays} label="Your plays from the team’s matches" facts={facts} onOpen={watch} className={styles.playsWide} />}
    </div>
  )
}

function Joined({ invite }: { invite: Invite }) {
  const phone = usePhone()
  const watch = useWatch(invite)
  const facts = playFacts(invite)

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <Crest tag={invite.team.tag} size={phone ? 60 : 72} className={styles.crest} />
        <h1 className={cx('t-display', styles.title)}>{invite.name ? `You’re in, ${invite.name}.` : 'You’re in.'}</h1>
        <p className={styles.line}>
          {invite.playCount > 0
            ? `${count(invite.playCount, 'play')} from team matches, now in My plays.`
            : 'Team matches show up in My plays.'}
        </p>
        {phone && <LinkPlays plays={invite.plays} label="Your plays from the team’s matches" facts={facts} onOpen={watch} className={styles.playsBelow} />}
        <div className={styles.buttons}>
          <ButtonLink to={pathTo('team') ?? '/'} variant="next" size="lg">
            Open the team page
          </ButtonLink>
          <ButtonLink to={pathTo('plays') ?? '/'} size="lg">
            Open My plays
          </ButtonLink>
        </div>
      </div>
      {!phone && <LinkPlays plays={invite.plays} label="Your plays from the team’s matches" facts={facts} onOpen={watch} className={styles.playsWide} />}
    </div>
  )
}
