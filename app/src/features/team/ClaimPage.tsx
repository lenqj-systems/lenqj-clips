import { useParams } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { usePageTitle } from '../../app/usePageTitle'
import { useAdapter } from '../../data/hooks'
import { count, duration, shortDate } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import type { Claim } from '../../domain/team'
import { DownloadButton } from '../../parts/DownloadButton'
import { PostButton } from '../../parts/PostButton'
import { postedLine } from '../../parts/usePosted'
import { ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { useClaim, useLinkSignIn, useTeamPosted } from './hooks'
import { factsLine, watchMontageItem, watchPlayItem } from './items'
import styles from './LinkPage.module.css'
import { BrokenLink, LinkPlays, SignInButtons } from './parts/LinkParts'
import { TeamMontageCard } from './parts/TeamMontageCard'

/** A teammate's link: the plays someone else's demo found for them, theirs once they sign in. */
export default function ClaimPage() {
  const { code = '' } = useParams()
  const { data: claim, error } = useClaim(code)
  usePageTitle(claim ? `${claim.name}’s plays` : undefined)

  if (claim === undefined) return error ? <BrokenLink ask="Ask your teammate for a new one." /> : null
  if (claim === null) return <BrokenLink ask="Ask your teammate for a new one." />
  return claim.claimed ? <Claimed claim={claim} /> : <Unclaimed claim={claim} />
}

function useWatch(claim: Claim) {
  const viewer = useViewer()
  const context = { kind: 'claim', code: claim.code } as const
  const line = factsLine(claim.match)
  const plays = claim.plays.map((play) => watchPlayItem(play, line, context))
  const montage = watchMontageItem(
    {
      id: claim.montage.id,
      title: 'Your montage',
      picture: claim.montage.picture,
      durationSec: claim.montage.durationSec,
      playCount: claim.plays.length,
      name: claim.name,
      line,
    },
    context,
  )
  return {
    play: (index: number) => viewer.open(plays, index),
    montage: () => viewer.open([montage, ...plays], 0),
  }
}

function Unclaimed({ claim }: { claim: Claim }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const watch = useWatch(claim)
  const { busy, signIn } = useLinkSignIn((provider) => adapter.team.acceptClaim(claim.code, provider))

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <h1 className={cx('t-display', styles.title)}>
          {claim.name}, you have {count(claim.plays.length, 'play')}.
        </h1>
        <p className={styles.line}>
          From {claim.from}’s demo of {matchTitle(claim.match)}, {shortDate(claim.match.playedOn)}.
        </p>
        {phone && <LinkPlays plays={claim.plays} label="Your plays" meta={roundLine} onOpen={watch.play} />}
        <SignInButtons busy={busy} onSignIn={signIn} note="They stay private until you post them." />
      </div>
      {!phone && <LinkPlays plays={claim.plays} label="Your plays" meta={roundLine} onOpen={watch.play} className={styles.playsWide} />}
    </div>
  )
}

function Claimed({ claim }: { claim: Claim }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const watch = useWatch(claim)
  const [posted, toggle] = useTeamPosted(claim.montage.id, claim.montage.posted, (_, next) => adapter.team.setClaimMontagePosted(claim.code, next))
  const length = duration(claim.montage.durationSec)

  return (
    <div className={cx('page', styles.page, styles.split)}>
      <div className={styles.text}>
        <h1 className={cx('t-display', styles.title)}>They’re yours, {claim.name}.</h1>
        <p className={styles.line}>
          {count(claim.plays.length, 'play')} and a <span className="num">{length}</span> montage, now in My plays.
        </p>

        <div className={styles.montage}>
          <TeamMontageCard
            picture={claim.montage.picture}
            durationSec={claim.montage.durationSec}
            label={`Watch your montage, ${length}`}
            onOpen={watch.montage}
            size={phone ? 'lg' : 'sm'}
            own
            caption={phone ? { title: 'Your montage', meta: 'Cut to music' } : undefined}
            className={styles.montageCard}
          />
          {!phone && (
            <div className={styles.montageText}>
              <p className={styles.montageTitle}>Your montage</p>
              <p className={cx(styles.montageMeta, 'num')}>{length} · cut to music</p>
            </div>
          )}
        </div>

        <div className={styles.buttons}>
          <DownloadButton target={{ kind: 'montage', id: claim.montage.id }} />
          <PostButton posted={posted} onToggle={toggle} />
        </div>
        <p className={styles.note}>{postedLine(posted)}</p>

        {phone && <LinkPlays plays={claim.plays} label="Your plays" meta={roundLine} onOpen={watch.play} />}

        <ButtonLink to={pathTo('plays') ?? '/'} variant="text" iconEnd="arrow" className={styles.onward}>
          Open My plays
        </ButtonLink>
      </div>
      {!phone && <LinkPlays plays={claim.plays} label="Your plays" meta={roundLine} onOpen={watch.play} className={styles.playsWide} />}
    </div>
  )
}

function roundLine(play: { round: number; weapon: string }): string {
  return `Round ${play.round} · ${play.weapon}`
}
