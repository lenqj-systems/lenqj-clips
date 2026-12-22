import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../app/features'
import { useSessionState } from '../../app/session'
import { usePageTitle } from '../../app/usePageTitle'
import { games } from '../../config/games'
import { useAdapter, useLibrary } from '../../data/hooks'
import { matchTitle, playsOf } from '../../domain/library'
import { type Billing, type Plan, money } from '../../domain/plan'
import type { Library, Picture as PictureData, Player } from '../../domain/types'
import { useFailed } from '../../parts/useFailed'
import { Button, ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Icon } from '../../ui/Icon'
import { Logo } from '../../ui/logo/Logo'
import { LowerThird } from '../../ui/LowerThird'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import { usePhone } from '../../ui/useMediaQuery'
import { Dock } from '../studio/parts/Dock'
import { Segmented } from '../studio/parts/Segmented'
import { BrandCard } from './BrandCard'
import { introLines } from './brandLines'
import { usePlan } from './hooks'
import styles from './Premium.module.css'

const SAMPLE_NOTE = 'Sample prices.'

/** The plans: what Free gives, what Premium adds, and getting it. */
export default function PremiumPage() {
  const { session } = useSessionState()
  const plan = usePlan()
  const library = useLibrary()
  const adapter = useAdapter()
  const failed = useFailed()
  const phone = usePhone()
  const [billing, setBilling] = useState<Billing>('month')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  usePageTitle('Premium')

  if (!plan.data) {
    return plan.error !== undefined ? (
      <div className="page">
        <p className={styles.loadError}>The plans didn’t load. Refresh the page to try again.</p>
      </div>
    ) : null
  }

  const data = plan.data
  const player = session?.player
  const shot = bestShot(library.data)
  const frames: FrameData = { player, plan: data, shot }

  const get = async () => {
    if (busy) return
    setBusy(true)
    try {
      await adapter.plan.checkout(billing)
      window.scrollTo?.(0, 0)
      setDone(true)
    } catch (error) {
      failed('Checkout didn’t open. Try again.')(error)
    } finally {
      setBusy(false)
    }
  }

  if (done && data.tier === 'premium') return <Done frames={frames} gains={data.gains} phone={phone} />

  const premium = data.tier === 'premium'
  const year = billing === 'year'
  const price = {
    big: money(year ? data.prices.year : data.prices.month),
    unit: year ? 'a year' : 'a month',
    sub: year ? `${money(data.prices.yearPerMonth)} a month` : '',
  }
  const signIn = `${pathTo('sign-in') ?? '/'}?next=${encodeURIComponent(pathTo('premium') ?? '/')}`

  const action = premium ? (
    <>
      <p className={styles.quiet}>Your plan</p>
      <p className={styles.cancelAnytime}>
        <Link to={pathTo('plan') ?? '/'} className={styles.inlineLink}>
          Manage your plan
        </Link>
      </p>
    </>
  ) : (
    <>
      {session ? (
        <>
          <Button variant="next" size="lg" block aria-disabled={busy || undefined} onClick={() => void get()}>
            {busy ? 'Opening checkout' : 'Get Premium'}
          </Button>
          <span role="status" className="visually-hidden">
            {busy ? 'Opening checkout' : ''}
          </span>
        </>
      ) : (
        <ButtonLink to={signIn} variant="next" size="lg" block>
          Get Premium
        </ButtonLink>
      )}
      <p className={styles.cancelAnytime}>Cancel anytime.</p>
    </>
  )

  const billingSwitch = (
    <Segmented
      label="Billing"
      value={billing}
      onChange={setBilling}
      options={[
        { value: 'month', label: 'Monthly' },
        { value: 'year', label: 'Yearly', note: '2 months free' },
      ]}
    />
  )

  const always = (
    <p className={styles.always}>
      <Icon name="check" size={16} stroke={2.4} />
      {data.alwaysFree}
    </p>
  )

  if (phone) {
    return (
      <div className="page">
        <div className={styles.phonePlans}>
          <h1 className="t-display">Premium</h1>
          <p className={styles.sub}>More videos. Your own intro. No mark.</p>
          <div className={styles.phoneFrame}>
            <PremiumFrame {...frames} />
          </div>
          <p className={cx(styles.price, styles.phonePrice)}>
            <span className="num">{price.big}</span> <span className={styles.unit}>{price.unit}</span>
          </p>
          <p className={cx(styles.priceNote, 'num')}>{price.sub}</p>
          <div className={styles.phoneSwitch}>{billingSwitch}</div>
          <div role="table" aria-label="Free and Premium" className={styles.phoneTable}>
            <div role="row" className={styles.phoneTableHead}>
              <span role="columnheader">Free</span>
              <span role="columnheader">Premium</span>
            </div>
            {data.features.map((feature) => (
              <div role="row" key={feature.id} className={styles.phoneRow}>
                <p role="rowheader" className={styles.phoneRowName}>
                  {feature.name}
                </p>
                <div className={styles.phoneRowValues}>
                  <span role="cell">{feature.free}</span>
                  <span role="cell">
                    <Icon name="check" size={15} stroke={2.4} />
                    {feature.premium}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className={styles.phoneAlways}>{always}</div>
          <p className={styles.sample}>{SAMPLE_NOTE}</p>
        </div>
        <Dock label="Premium">{action}</Dock>
      </div>
    )
  }

  const rows = data.features
  return (
    <div className="page">
      <div role="table" aria-label="Free and Premium" className={styles.plans}>
        <div role="row" className={styles.row}>
          <div role="columnheader" className={styles.labelHead}>
            <h1 className="t-display">Premium</h1>
            <p className={styles.sub}>More videos. Your own intro. No mark.</p>
            <div className={styles.switchRow}>{billingSwitch}</div>
            {always}
          </div>
          <div role="columnheader" className={styles.colHead}>
            <FreeFrame {...frames} />
            <h2 className={styles.planName}>Free</h2>
            <p className={cx(styles.price, 'num')}>{money({ cents: 0, currency: 'EUR' })}</p>
            <p className={styles.priceNote}>Always</p>
            {!premium && session ? (
              <>
                <p className={styles.quiet}>Your plan</p>
                <p aria-hidden="true" className={styles.cancelAnytime} />
              </>
            ) : null}
          </div>
          <div role="columnheader" className={cx(styles.colHead, styles.premiumCol, styles.premiumHead)}>
            <PremiumFrame {...frames} />
            <h2 className={styles.planName}>Premium</h2>
            <p className={styles.price}>
              <span className="num">{price.big}</span> <span className={styles.unit}>{price.unit}</span>
            </p>
            <p className={cx(styles.priceNote, 'num')}>{price.sub}</p>
            {action}
          </div>
        </div>
        {rows.map((feature, i) => {
          const last = i === rows.length - 1
          return (
            <div key={feature.id} role="row" className={styles.row}>
              <div role="rowheader" className={cx(styles.cell, styles.cellLabel, last && styles.cellEnd)}>
                {feature.name}
              </div>
              <div role="cell" className={cx(styles.cell, styles.cellValue, last && styles.cellEnd)}>
                {feature.free}
              </div>
              <div role="cell" className={cx(styles.cell, styles.cellValue, styles.cellPremium, styles.premiumCol, last && styles.cellLast)}>
                <Icon name="check" size={16} stroke={2.4} />
                {feature.premium}
              </div>
            </div>
          )
        })}
      </div>
      <p className={styles.sample}>{SAMPLE_NOTE}</p>
    </div>
  )
}

/** "You’re Premium.": what the player just got, and where to use it. */
function Done({ frames, gains, phone }: { frames: FrameData; gains: readonly string[]; phone: boolean }) {
  return (
    <div className="page">
      <div className={styles.done}>
        <PremiumFrame {...frames} size={phone ? 'sm' : 'lg'} />
        <div>
          <h1 className="t-display">You’re Premium.</h1>
          <ul className={styles.gains}>
            {gains.map((gain) => (
              <li key={gain}>
                <Icon name="check" size={17} stroke={2.4} />
                {gain}
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            <ButtonLink to={pathTo('studio') ?? '/'} variant="next" size="lg" block={phone}>
              Open Studio
            </ButtonLink>
            <ButtonLink to={pathTo('plan') ?? '/'} variant="tonal" size="lg" block={phone}>
              Set your intro
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  )
}

interface Shot {
  picture: PictureData
  title: string
  meta: string
}

interface FrameData {
  player: Player | undefined
  plan: Plan
  shot: Shot
}

/** The player's newest best play, to show both videos on; a map picture for visitors. */
function bestShot(library: Library | undefined): Shot {
  for (const match of library?.matches ?? []) {
    const best = playsOf(match, library?.plays ?? {}).find((play) => play.best)
    if (best) return { picture: best.picture, title: best.title, meta: `${matchTitle(match)} · round ${best.round}` }
  }
  const game = games.list()[0]
  const map = game?.maps.list()[0]
  const picture = map?.pictures[0]
  if (!picture) throw new Error('The game config needs a map picture for the plans.')
  return { picture, title: 'Your best play', meta: map.name }
}

/** Free: the Lenqj lower third and the Lenqj mark, 1080p. */
function FreeFrame({ player, shot }: FrameData) {
  return (
    <div role="img" aria-label="A free video: the Lenqj lower third and the Lenqj mark, 1080p at 30 frames a second" className={styles.frame}>
      <Frame ratio="16 / 9" radius="var(--r-row)">
        <Picture picture={shot.picture} alt="" />
        <span className={styles.frameShadeFree} />
        <span className={styles.third}>
          <LowerThird name={player?.name ?? 'You'} avatar={player?.avatar} title={shot.title} meta={shot.meta} animate={false} />
        </span>
        <span className={styles.mark}>
          <Logo height={13} />
        </span>
        <Pill className={styles.frameTag}>1080p · 30</Pill>
      </Frame>
    </div>
  )
}

/** Premium: the player's own intro card and no mark, 1440p. */
function PremiumFrame({ player, plan, shot, size = 'sm' }: FrameData & { size?: 'lg' | 'sm' }) {
  return (
    <div role="img" aria-label="A Premium video: your own intro card and no mark, 1440p at 60 frames a second" className={styles.frame}>
      <Frame ratio="16 / 9" radius="var(--r-row)">
        <Picture picture={shot.picture} alt="" />
        <span className={styles.frameShade} />
        <span className={styles.center}>
          <BrandCard name={player?.name ?? 'You'} avatar={player?.avatar} lines={player ? introLines(plan.brandText, plan.brand) : []} size={size} />
        </span>
        <Pill className={styles.frameTag}>1440p · 60</Pill>
      </Frame>
    </div>
  )
}
