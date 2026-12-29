import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { shortDate, score } from '../../../domain/format'
import { matchTitle, sourceName, whereAndWhen } from '../../../domain/library'
import { outcomeOf } from '../../../domain/outcome'
import type { Match } from '../../../domain/types'
import { cx } from '../../../ui/cx'
import { Frame, Picture } from '../../../ui/Picture'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './Overview.module.css'
import { ResultPill } from '../../../ui/ResultPill'
import { ShowAll } from '../../../ui/ShowAll'
import { WholeScore } from '../../../ui/WholeScore'

/** How many the list shows before "Show all". */
const FIRST = 8

/** Every match counted, newest first, each opening its own page. */
export function MatchList({ matches }: { matches: readonly Match[] }) {
  const phone = usePhone()

  return (
    <section aria-labelledby="stats-matches" className={styles.matches}>
      <h2 id="stats-matches" className="t-title">
        Matches
      </h2>
      <ShowAll items={matches} first={FIRST} what="matches" className={styles.more}>
        {(shown) => (
          <div className={styles.table}>
            {!phone && (
              <div aria-hidden="true" className={styles.columns}>
                <span />
                <span>Match</span>
                <span className={styles.right}>Date</span>
                <span className={styles.right}>K–D</span>
                <span className={styles.right}>ADR</span>
                <span className={styles.right}>Rating</span>
                <span className={styles.right}>Result</span>
              </div>
            )}
            <ul className={styles.list}>
              {shown.map((match) => (
                <li key={match.id}>
                  <MatchRow match={match} phone={phone} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </ShowAll>
    </section>
  )
}

function MatchRow({ match, phone }: { match: Match; phone: boolean }) {
  const outcome = outcomeOf(match.score)
  const title = matchTitle(match)
  const kd = score(match.stats.kills, match.stats.deaths)
  const rating = match.stats.rating?.toFixed(2) ?? '—'

  return (
    <Link
      to={pathTo('stats-match', { matchId: match.id }) ?? '#'}
      className={styles.match}
      aria-label={`${title}, ${whereAndWhen(match)}, ${kd} kills and deaths, rating ${rating}, ${outcome}. Open the match`}
    >
      <Frame ratio="16 / 9" radius={phone ? 7 : 9} className={styles.cover}>
        <Picture picture={match.picture} alt="" />
      </Frame>
      <span className={styles.matchTitle}>
        <strong>
          <WholeScore>{title}</WholeScore>
        </strong>
        <span>{phone ? whereAndWhen(match) : sourceName(match.gameId, match.sourceId)}</span>
      </span>
      {phone ? (
        <span className={styles.phoneFigures}>
          <strong>{rating}</strong>
          <span>{kd}</span>
        </span>
      ) : (
        <>
          <span className={cx(styles.cell, styles.date)}>{shortDate(match.playedOn)}</span>
          <span className={styles.cell}>{kd}</span>
          <span className={styles.cell}>{match.stats.adr ?? '—'}</span>
          <span className={cx(styles.cell, styles.strong)}>{rating}</span>
        </>
      )}
      <span className={styles.result}>
        <ResultPill outcome={outcome} />
      </span>
    </Link>
  )
}
