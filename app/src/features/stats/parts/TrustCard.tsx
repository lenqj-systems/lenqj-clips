import { TRUST_LEVELS, type TrustEstimate } from '../../../domain/stats'
import { cx } from '../../../ui/cx'
import { Icon } from '../../../ui/Icon'
import styles from './Overview.module.css'
import panel from './Panel.module.css'

const LEVEL = { low: 'Low', fair: 'Fair', good: 'Good', high: 'High' } as const
const ORDINAL = ['first', 'second', 'third', 'fourth']

/** Trust: our estimate from the player's demos, on four steps, and what it is made of. */
export function TrustCard({ trust }: { trust: TrustEstimate }) {
  const at = TRUST_LEVELS.indexOf(trust.level)
  const signals: [string, string][] = [
    ['Matches finished', `${trust.matchesFinished} of ${trust.matchesPlayed}`],
    ['Teamkills', String(trust.teamkills)],
    ['Team damage a match', String(trust.teamDamagePerMatch)],
    ['AFK rounds', String(trust.afkRounds)],
  ]
  return (
    <section aria-labelledby="stats-trust" className={cx(panel.panel, styles.trust)}>
      <div className={styles.trustHead}>
        <h2 id="stats-trust" className={panel.title}>
          <Icon name="shield" size={18} />
          Trust
        </h2>
        <span className={styles.estimate}>Our estimate</span>
      </div>
      <p className={styles.level}>{LEVEL[trust.level]}</p>
      <div
        role="img"
        aria-label={`Trust: ${LEVEL[trust.level].toLowerCase()}, ${ORDINAL[at] ?? ''} of ${TRUST_LEVELS.length} levels`}
        className={styles.meter}
      >
        {TRUST_LEVELS.map((level, i) => (
          <span key={level} aria-hidden="true" className={cx(styles.step, i <= at && styles.reached, i === at && styles.current)}>
            {LEVEL[level]}
          </span>
        ))}
      </div>
      <dl className={styles.signals}>
        {signals.map(([label, value]) => (
          <div key={label} className={styles.signal}>
            <dt>{label}</dt>
            <dd className="num">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
