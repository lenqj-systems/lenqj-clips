import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { won } from '../../../domain/stats'
import { shortDate, score } from '../../../domain/format'
import { matchTitle, sourceName, whereAndWhen } from '../../../domain/library'
import type { Match } from '../../../domain/types'
import { Button } from '../../../ui/Button'
import { cx } from '../../../ui/cx'
import { Frame, Picture } from '../../../ui/Picture'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './Overview.module.css'
import { ResultPill } from '../../../ui/ResultPill'

const FIRST = 8

/** Every match counted, newest first, each opening its own page. The first eight show until asked. */
export function MatchList({ matches }: { matches: readonly Match[] }) {
  const phone = usePhone()
  const [all, setAll] = useState(false)
  const shown = all ? matches : matches.slice(0, FIRST)

  return (
    <section aria-labelledby="stats-matches" className={styles.matches}>
      <h2 id="stats-matches" className="t-title">
        Matches
      </h2>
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
          {shown.map((match) => {
            const win = won(match)
            const title = matchTitle(match)
            const kd = score(match.stats.kills, match.stats.deaths)
            const rating = match.stats.rating?.toFixed(2) ?? '—'
            return (
              <li key={match.id}>
                <Link
                  to={pathTo('stats-match', { matchId: match.id }) ?? '#'}
                  className={styles.match}
                  aria-label={`${title}, ${whereAndWhen(match)}, ${kd} kills and deaths, rating ${rating}, ${win ? 'win' : 'loss'}. Open the match`}
                >
                  <Frame ratio="16 / 9" radius={phone ? 7 : 9} className={styles.cover}>
                    <Picture picture={match.picture} alt="" />
                  </Frame>
                  <span className={styles.matchTitle}>
                    <strong>{title}</strong>
                    <span>{phone ? whereAndWhen(match) : sourceName(match.gameId, match.sourceId)}</span>
                  </span>
                  {phone ? (
                    <span className={cx(styles.phoneFigures, 'num')}>
                      <strong>{rating}</strong>
                      <span>{kd}</span>
                    </span>
                  ) : (
                    <>
                      <span className={cx(styles.cell, styles.date, 'num')}>{shortDate(match.playedOn)}</span>
                      <span className={cx(styles.cell, 'num')}>{kd}</span>
                      <span className={cx(styles.cell, 'num')}>{match.stats.adr ?? '—'}</span>
                      <span className={cx(styles.cell, styles.strong, 'num')}>{rating}</span>
                    </>
                  )}
                  <span className={styles.result}>
                    <ResultPill win={win} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      {matches.length > FIRST && (
        <Button className={styles.more} onClick={() => setAll((was) => !was)}>
          {all ? 'Show fewer' : `Show all ${matches.length}`}
        </Button>
      )}
    </section>
  )
}
