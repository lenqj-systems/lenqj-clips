import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { count } from '../../../domain/format'
import { dayMonth, videosLeft } from '../../../domain/plan'
import { Icon } from '../../../ui/Icon'
import { usePlan } from '../../premium/hooks'
import styles from './parts.module.css'

/** "2 of 3 free videos left this month", with a segment for each and the way to Premium. */
export function FreeCounter() {
  const { data: plan } = usePlan()
  if (!plan) return null
  const left = videosLeft(plan)
  const premium = pathTo('premium')

  if (plan.tier === 'premium') {
    return (
      <div className={styles.counter}>
        <p className={styles.counterText}>
          <span className="num">{left}</span> of <span className="num">{plan.videosPerMonth}</span> videos left this month
        </p>
      </div>
    )
  }

  return (
    <div className={styles.counter}>
      <div className={styles.counterRow}>
        <span aria-hidden="true" className={styles.segments}>
          {Array.from({ length: plan.videosPerMonth }, (_, i) => (
            <span key={i} className={styles.segment} data-left={i < left} />
          ))}
        </span>
        <p role="status" className={`${styles.counterText} num`}>
          {left > 0
            ? `${left} of ${count(plan.videosPerMonth, 'free video', 'free videos')} left this month`
            : `No free videos left · next on ${dayMonth(plan.nextVideos)}`}
        </p>
      </div>
      {premium && (
        <Link to={premium} className={styles.premiumLink}>
          Premium
          <Icon name="arrow" size={16} />
        </Link>
      )}
    </div>
  )
}
