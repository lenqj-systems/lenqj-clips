import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { useAdapter, useLibrary } from '../../data/hooks'
import { count, duration, shortDate } from '../../domain/format'
import { matchFacts, matchTitle, roundFacts } from '../../domain/library'
import type { Claim } from '../../domain/teammates'
import type { Player } from '../../domain/types'
import { DownloadButton } from '../../parts/DownloadButton'
import { Missing } from '../../parts/Missing'
import { PageMessage } from '../../parts/PageMessage'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { montageItem, playItem } from '../../viewer/items'
import { useClaim, useLinkSignIn, useTeamPosted } from './hooks'
import { watchMontageItem, watchPlayItem } from './items'
import styles from './LinkPage.module.css'
import { BrokenLink, LinkPlays, SignInButtons } from './parts/LinkParts'
import { TeamMontageCard } from './parts/TeamMontageCard'

/** A teammate's link: the plays someone else's demo found for them, theirs once they sign in. */
export default function ClaimPage() {
  const { code = '' } = useParams()
  const { session } = useSessionState()
  const { data: claim, error, loading, retry } = useClaim(code)
  usePageTitle(claim ? `${claim.name}’s plays` : undefined)

  if (claim === undefined) return <Missing waiting={loading} error={error} retry={retry} />
  if (claim === null) return <BrokenLink ask="Ask your teammate for a new one" />
  if (claim.state === 'taken') return <Taken claim={claim} />
  if (claim.state === 'open' || !session) return <Open claim={claim} />
  return <Yours claim={claim} player={session.player} />
}

function useClaimSignIn(claim: Claim) {
  const adapter = useAdapter()
  return useLinkSignIn((provider) => adapter.teammates.acceptClaim(claim.code, provider))
}

/** Waiting for its player. Whoever is signed in already is somebody else, or the player with another account. */
function Open({ claim }: { claim: Claim }) {
  const phone = usePhone()
  const viewer = useViewer()
  const { session } = useSessionState()
  const { busy, signIn } = useClaimSignIn(claim)
  const other = session?.player.name
  const facts = matchFacts(claim.match)
  const watch = (index: number) => viewer.open(claim.plays.map((play) => watchPlayItem(play, facts, { kind: 'claim', code: claim.code })), index)
  const howMany = count(claim.plays.length, 'play')
  const one = claim.plays.length === 1
  const [stay, them] = one ? ['It stays', 'it'] : ['They stay', 'them']
  const plays = (className: string | undefined) => (
    <LinkPlays plays={claim.plays} label={other ? `${claim.name}’s plays` : 'Your plays'} own={!other} facts={roundFacts} onOpen={watch} className={className} />
  )

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <h1 className={cx('t-display', styles.title)}>{other ? `${howMany} for ${claim.name}` : `${claim.name}, you have ${howMany}`}</h1>
        <p className={styles.line}>
          From {claim.from ? `${claim.from}’s demo of ` : ''}
          <span className="keep">{matchTitle(claim.match)}</span>, {shortDate(claim.match.playedOn)}
        </p>
        {phone && plays(styles.playsBelow)}
        {other && (
          <p className={styles.line}>
            You’re signed in as {other}. Only {claim.name}’s own account can take {them}.
          </p>
        )}
        <SignInButtons busy={busy} onSignIn={signIn} note={`${stay} private until ${other ? `${claim.name} posts` : 'you post'} ${them}`} />
      </div>
      {!phone && plays(styles.playsWide)}
    </div>
  )
}

/** They went to their player already: that player signs in here, anyone else has nothing to see. */
function Taken({ claim }: { claim: Claim }) {
  const { session } = useSessionState()
  const { busy, signIn } = useClaimSignIn(claim)
  const title = `${claim.name} has these plays`
  if (session) return <PageMessage title={title} line={`Private until ${claim.name} posts them`} />
  return (
    <PageMessage title={title} line={`If you’re ${claim.name}, sign in to see them`}>
      <SignInButtons busy={busy} onSignIn={signIn} />
    </PageMessage>
  )
}

function Yours({ claim, player }: { claim: Claim; player: Player }) {
  const phone = usePhone()
  const watch = useYours(claim, player)
  const { montage } = claim
  const howMany = count(claim.plays.length, 'play')
  const plays = (className: string | undefined) => (
    <LinkPlays plays={claim.plays} label="Your plays" facts={roundFacts} onOpen={watch.play} className={className} />
  )
  const onward = pathTo('plays') ?? '/'

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <h1 className={cx('t-display', styles.title)}>
          {claim.plays.length > 1 || montage ? 'They’re' : 'It’s'} yours, {claim.name}
        </h1>
        <p className={styles.line}>
          {montage ? `${howMany} and a ${duration(montage.durationSec)} montage` : howMany}, now in My plays
        </p>
        {montage && <YourMontage claim={claim} montage={montage} onOpen={watch.montage} />}
        {phone && plays(styles.playsBelow)}
        {montage ? (
          <ButtonLink to={onward} variant="text" iconEnd="arrow" className={styles.onward}>
            Open My plays
          </ButtonLink>
        ) : (
          <div className={styles.buttons}>
            <ButtonLink to={onward} variant="next">
              Open My plays
            </ButtonLink>
          </div>
        )}
      </div>
      {!phone && plays(styles.playsWide)}
    </div>
  )
}

function YourMontage({ claim, montage, onOpen }: { claim: Claim; montage: NonNullable<Claim['montage']>; onOpen: () => void }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const [posted, toggle] = useTeamPosted(montage.id, montage.posted, (id, next) => adapter.teammates.setMontagePosted(id, next))

  return (
    <>
      <div className={styles.montage}>
        <TeamMontageCard
          picture={montage.picture}
          durationSec={montage.durationSec}
          label={`Watch your montage, ${duration(montage.durationSec)}`}
          onOpen={onOpen}
          size={phone ? 'lg' : 'sm'}
          own
          className={styles.montageCard}
        />
        <div className={styles.montageText}>
          <p className={styles.montageTitle}>Your montage</p>
          <p className={styles.montageMeta}>{matchTitle(claim.match)}</p>
        </div>
      </div>
      <div className={styles.buttons}>
        <DownloadButton target={{ kind: 'montage', id: montage.id }} video={montage.video} />
        <PostButton posted={posted} onToggle={toggle} />
      </div>
      <p className={styles.note}>{postedLine(posted)}</p>
    </>
  )
}

/** The videos in the viewer. The ones that are in the player's library open as any of theirs, with all there is to do. */
function useYours(claim: Claim, player: Player) {
  const viewer = useViewer()
  const { data: library } = useLibrary()
  const context = { kind: 'claim', code: claim.code } as const
  const facts = matchFacts(claim.match)
  const match = library?.matches.find((one) => one.id === claim.match.id)
  const plays = claim.plays.map((play) => {
    const own = library?.plays[play.id]
    return own ? playItem(own, match, player) : watchPlayItem(play, facts, context)
  })

  const montage = () => {
    if (!claim.montage) return
    const own = match?.montage?.id === claim.montage.id ? montageItem(match, player) : undefined
    const watched = { ...claim.montage, title: 'Your montage', playCount: claim.plays.length, name: claim.name, facts }
    viewer.open([own ?? watchMontageItem(watched, context), ...plays], 0)
  }
  return { play: (index: number) => viewer.open(plays, index), montage }
}
