import { useState } from 'react'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { useAdapter, useLibrary } from '../../data/hooks'
import { playsOf } from '../../domain/library'
import { type Brand, type Plan, dayMonth, longDate, money } from '../../domain/plan'
import type { Library, Picture as PictureData, Player } from '../../domain/types'
import { Missing } from '../../parts/Missing'
import { useDownload } from '../../parts/useDownload'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { PageHead } from '../../ui/PageHead'
import { Pill } from '../../ui/Pill'
import { useNarrow, usePhone } from '../../ui/useMediaQuery'
import parts from '../studio/parts/parts.module.css'
import { Segmented } from '../studio/parts/Segmented'
import { SwitchRow } from '../../ui/SwitchRow'
import { BrandCard, OutroCard } from './BrandCard'
import { BrandVideo } from './BrandVideo'
import { Gains } from './Gains'
import { introLines, outroLines } from './brandLines'
import { usePlan } from './hooks'
import styles from './Premium.module.css'

type Card = 'intro' | 'outro'

/** Your plan: the intro and outro, renewal, the card, cancelling, receipts. */
export default function PlanPage() {
  const { session } = useSessionState()
  const plan = usePlan()
  const library = useLibrary()
  const phone = usePhone()
  const narrow = useNarrow()
  usePageTitle('Your plan')

  if (!plan.data || !session) return <Missing waiting={plan.loading || !session} error={plan.error} retry={plan.retry} />

  const data = plan.data
  const free = data.tier === 'free'
  const picture = backdrop(library.data)
  const card = free ? <FreePlanCard plan={data} /> : <PlanCard plan={data} phone={phone} />
  const Videos = free ? PremiumAdds : BrandSection
  const videos = <Videos plan={data} player={session.player} picture={picture} phone={phone} />
  const receipts = data.receipts.length > 0 && <Receipts plan={data} />

  return (
    <div className="page">
      <PageHead title="Your plan" />
      {narrow ? (
        <div className={cx(styles.side, !phone && receipts && styles.sidePair)}>
          {card}
          {phone && videos}
          {receipts}
          {!phone && videos}
        </div>
      ) : (
        <div className={styles.manage}>
          {videos}
          <div className={styles.side}>
            {card}
            {receipts}
          </div>
        </div>
      )}
    </div>
  )
}

/** The newest best play, behind the intro and outro. */
function backdrop(library: Library | undefined): PictureData | undefined {
  for (const match of library?.matches ?? []) {
    const best = playsOf(match, library?.plays ?? {}).find((play) => play.best)
    if (best) return best.picture
  }
  return undefined
}

interface VideosProps {
  plan: Plan
  player: Player
  picture: PictureData | undefined
  phone: boolean
}

/** On Free: a video as Premium would make it, on the player's own best play, and what else it adds. */
function PremiumAdds({ plan, player, picture, phone }: VideosProps) {
  const lines = introLines(plan.brandText, plan.brand)
  return (
    <section aria-labelledby="adds-head" className={styles.brand}>
      <h2 id="adds-head" className={styles.brandTitle}>
        With Premium
      </h2>
      <div className={styles.adds}>
        <BrandVideo label={['A Premium video with your intro', player.name, ...lines].join(', ')} picture={picture} radius={phone ? 'var(--r-row)' : 'var(--r-frame)'}>
          <BrandCard name={player.name} avatar={player.avatar} lines={lines} size={phone ? 'lg' : 'xl'} />
        </BrandVideo>
        <Gains gains={plan.gains} wide />
      </div>
    </section>
  )
}

/** The intro or the outro, as the next videos will have it, with what each one shows. */
function BrandSection({ plan, player, picture, phone }: VideosProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const [card, setCard] = useState<Card>('intro')
  const [saved, setSaved] = useState(false)
  const { brand, brandText } = plan

  const set = (key: keyof Brand, on: boolean) => {
    adapter.plan.setBrand({ ...brand, [key]: on }).then(
      () => setSaved(true),
      failed('That didn’t save. Try again.'),
    )
  }

  const lines = card === 'intro' ? introLines(brandText, brand) : outroLines(brandText, brand)
  const label =
    card === 'intro' ? ['Your intro', player.name, ...lines].join(', ') : ['Your outro', player.name, ...lines.map((l) => l.charAt(0).toLowerCase() + l.slice(1))].join(', ')

  return (
    <section aria-labelledby="brand-head" className={styles.brand}>
      <div className={styles.sectionHead}>
        <h2 id="brand-head" className={styles.brandTitle}>
          Your intro and outro
        </h2>
        <Segmented
          label="Show"
          value={card}
          onChange={setCard}
          options={[
            { value: 'intro', label: 'Intro' },
            { value: 'outro', label: 'Outro' },
          ]}
        />
      </div>
      <BrandVideo label={label} picture={picture} radius={phone ? 'var(--r-row)' : 'var(--r-frame)'}>
        {card === 'intro' ? (
          <BrandCard name={player.name} avatar={player.avatar} lines={lines} size={phone ? 'lg' : 'xl'} />
        ) : (
          // The taller of the two: on a phone only its small size stays inside the picture.
          <OutroCard name={player.name} avatar={player.avatar} lines={lines} size={phone ? 'sm' : 'xl'} />
        )}
      </BrandVideo>
      <div className={styles.switches}>
        {card === 'intro' ? (
          <>
            <SwitchRow label="Team" note={brandText.team} on={brand.team} onChange={(on) => set('team', on)} />
            <SwitchRow label="Rating" note={brandText.rating && `Your rating, ${brandText.rating}`} on={brand.rating} onChange={(on) => set('rating', on)} />
          </>
        ) : (
          <>
            <SwitchRow label="Your page" note={brandText.page} on={brand.page} onChange={(on) => set('page', on)} />
            <SwitchRow label="Score" note="The match the video is from" on={brand.score} onChange={(on) => set('score', on)} />
          </>
        )}
      </div>
      <p role="status" className={styles.note}>
        {saved ? 'Saved. Your next videos use it.' : ''}
      </p>
    </section>
  )
}

/** Premium: what it costs, when it renews, the videos used, the card, switching and cancelling. */
function PlanCard({ plan, phone }: { plan: Plan; phone: boolean }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const [asking, setAsking] = useState(false)
  const [opening, setOpening] = useState(false)
  const next = plan.nextPayment ? dayMonth(plan.nextPayment) : undefined
  const yearly = plan.billing === 'year'

  const price = yearly ? `${money(plan.prices.year)} a year` : `${money(plan.prices.month)} a month`
  const nextLine = !next
    ? ''
    : plan.ending
      ? `Ends on ${next}. Then you’re on Free.`
      : plan.yearlyNext
        ? `Yearly from ${next}: ${money(plan.prices.year)} a year.`
        : `Next payment on ${next}.`

  const notDone = failed('That didn’t go through. Try again.')
  const changeCard = () => {
    if (opening) return
    setOpening(true)
    adapter.plan
      .changeCard()
      .catch(notDone)
      .finally(() => setOpening(false))
  }
  const end = (ending: boolean) => {
    adapter.plan.setEnding(ending).then(() => setAsking(false), notDone)
  }

  return (
    <section aria-labelledby="plan-head" className={styles.card}>
      <div className={styles.cardHead}>
        <h2 id="plan-head" className={styles.cardTitle}>
          Premium
        </h2>
        {plan.ending ? <span className={styles.lineOutline}>Ending</span> : <Pill tone="bone">Active</Pill>}
      </div>
      <p className={cx(styles.planLine, 'num')}>{price}</p>
      <p role="status" className={cx(styles.planNext, 'num')}>
        {nextLine}
      </p>
      <Usage plan={plan} />
      {plan.card && (
        <div className={styles.cardRow}>
          <span className="num">Card ending {plan.card}</span>
          <button type="button" className={parts.textButton} aria-disabled={opening || undefined} onClick={changeCard}>
            {opening ? 'Opening the payment page' : 'Change'}
          </button>
          <span role="status" className="visually-hidden">
            {opening ? 'Opening the payment page' : ''}
          </span>
        </div>
      )}
      {plan.ending ? (
        <div className={styles.confirm}>
          <Button variant="next" size={phone ? 'md' : 'lg'} block onClick={() => end(false)}>
            Keep Premium
          </Button>
        </div>
      ) : asking ? (
        <div role="group" aria-label="Cancel Premium" className={styles.confirm}>
          <p className={styles.confirmTitle}>Cancel Premium?</p>
          <p className={styles.confirmText}>
            You keep it until {next}. Then you’re on Free: {plan.freeVideosPerMonth} videos a month and the Lenqj mark.
          </p>
          <div className={cx(styles.confirmButtons, phone && styles.confirmStack)}>
            <Button variant="next" onClick={() => end(true)}>
              Cancel Premium
            </Button>
            <Button variant="tonal" onClick={() => setAsking(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.cardActions}>
          {!yearly && (
            <Button variant="tonal" block onClick={() => void adapter.plan.setYearlyNext(!plan.yearlyNext).catch(notDone)}>
              {plan.yearlyNext ? 'Stay on monthly' : `Switch to yearly and save ${money(plan.prices.yearSaves)}`}
            </Button>
          )}
          <button type="button" className={cx(parts.textButton, styles.centered)} onClick={() => setAsking(true)}>
            Cancel Premium
          </button>
        </div>
      )}
    </section>
  )
}

/** This month's Studio videos, used against the plan's. */
function Usage({ plan }: { plan: Plan }) {
  const share = plan.videosPerMonth ? Math.min(1, plan.videosUsed / plan.videosPerMonth) : 0
  return (
    <div className={styles.usage}>
      <div className={styles.usageRow}>
        <span>Studio videos</span>
        <span className="num soft">
          {plan.videosUsed} of {plan.videosPerMonth} this month
        </span>
      </div>
      <span aria-hidden="true" className={styles.usageBar}>
        <span style={{ width: `${Math.round(share * 100)}%` }} />
      </span>
    </div>
  )
}

/** On Free: the videos used, when more come, and Premium. */
function FreePlanCard({ plan }: { plan: Plan }) {
  return (
    <section aria-labelledby="plan-head" className={styles.card}>
      <div className={styles.cardHead}>
        <h2 id="plan-head" className={styles.cardTitle}>
          Free
        </h2>
        <Pill tone="bone">Active</Pill>
      </div>
      <p className={cx(styles.planNext, 'num')}>New videos on {dayMonth(plan.nextVideos)}.</p>
      <Usage plan={plan} />
      <div className={styles.freeAction}>
        <ButtonLink to={pathTo('premium') ?? '/'} variant="next" size="lg" block>
          Get Premium
        </ButtonLink>
        <p className={styles.cancelAnytime}>Cancel anytime.</p>
      </div>
    </section>
  )
}

/** Receipts, newest first, each one a PDF. */
function Receipts({ plan }: { plan: Plan }) {
  const adapter = useAdapter()
  const download = useDownload()
  const [got, setGot] = useState<ReadonlySet<string>>(new Set())

  const get = (id: string) => {
    void download(adapter.plan.requestReceipt(id)).then((done) => {
      if (done) setGot((known) => new Set(known).add(id))
    })
  }

  return (
    <section aria-labelledby="receipts-head">
      <h2 id="receipts-head" className={styles.receiptsTitle}>
        Receipts
      </h2>
      <ul className={styles.receipts}>
        {plan.receipts.map((receipt) => {
          const date = longDate(receipt.date)
          const sum = money(receipt.amount)
          const done = got.has(receipt.id)
          return (
            <li key={receipt.id} className={styles.receipt}>
              <span className="num">{date}</span>
              <span className="num soft">{sum}</span>
              <Button variant="tonal" size="sm" icon={done ? 'check' : 'download'} aria-label={`${done ? 'Downloaded' : 'PDF'}, receipt for ${date}, ${sum}`} onClick={() => get(receipt.id)}>
                {done ? 'Downloaded' : 'PDF'}
              </Button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

