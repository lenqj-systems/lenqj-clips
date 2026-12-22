import { useId, useState } from 'react'
import { count, shortDate } from '../../domain/format'
import { matchTitle, sourceName, whereAndWhen } from '../../domain/library'
import type { Match, Play, Player } from '../../domain/types'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Facts } from '../../ui/Facts'
import { Icon } from '../../ui/Icon'
import { Frame, Picture } from '../../ui/Picture'
import { usePhone } from '../../ui/useMediaQuery'
import { MatchDetails } from './MatchDetails'
import styles from './PlaysPage.module.css'
import { useMarkSeen } from './useMarkSeen'

const PAGE = 5

interface DemoListProps {
  matches: readonly Match[]
  plays: Readonly<Record<string, Play>>
  player: Player
}

/** Every demo the player has, newest first and newest open. Five at a time. */
export function DemoList({ matches, plays, player }: DemoListProps) {
  const seen = useMarkSeen()
  const [shown, setShown] = useState(PAGE)
  const [openId, setOpenId] = useState<string | null>(matches[0]?.id ?? null)

  const toggle = (match: Match) => {
    const opening = openId !== match.id
    setOpenId(opening ? match.id : null)
    if (opening) seen(match)
  }

  return (
    <div className={styles.demoList}>
      <ul className={styles.demos}>
        {matches.slice(0, shown).map((match) => (
          <DemoRow
            key={match.id}
            match={match}
            plays={plays}
            player={player}
            open={openId === match.id}
            onToggle={() => toggle(match)}
          />
        ))}
      </ul>
      {shown < matches.length && (
        <Button className={styles.more} onClick={() => setShown((was) => was + PAGE)}>
          Show more demos
        </Button>
      )}
    </div>
  )
}

interface DemoRowProps {
  match: Match
  plays: Readonly<Record<string, Play>>
  player: Player
  open: boolean
  onToggle: () => void
}

function DemoRow({ match, plays: allPlays, player, open, onToggle }: DemoRowProps) {
  const panelId = useId()
  const phone = usePhone()
  const { uploadedBy: from } = match
  const plays = match.playIds.length ? count(match.playIds.length, 'play') : 'No plays'
  const source = sourceName(match.gameId, match.sourceId)

  return (
    <li className={cx(styles.demo, open && styles.demoOpen)}>
      <h2 className={styles.demoHeading}>
        <button type="button" className={styles.demoButton} aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
          <Frame ratio="16 / 9" radius="var(--r-sm)" className={styles.demoThumb}>
            <Picture picture={match.picture} alt="" />
          </Frame>
          <span className={styles.demoText}>
            <span className={styles.demoTitle}>{matchTitle(match)}</span>
            <span className="visually-hidden">, </span>
            {phone ? (
              <Facts
                facts={[from ? `From ${from}, ${shortDate(match.playedOn)}` : whereAndWhen(match), plays]}
                layout="ends"
                className={styles.demoMeta}
              />
            ) : (
              <span className={styles.demoMeta}>{from ? `${source}, from ${from}` : source}</span>
            )}
          </span>
          {!phone && (
            <>
              <span className="visually-hidden">, </span>
              <span className={cx(styles.demoCell, 'num')}>{shortDate(match.playedOn)}</span>
              <span className="visually-hidden">, </span>
              <span className={cx(styles.demoCell, 'num')}>{plays}</span>
            </>
          )}
          <span aria-hidden="true" className={styles.chevron}>
            <Icon name={open ? 'up' : 'down'} size={18} />
          </span>
        </button>
      </h2>
      <div id={panelId} hidden={!open} className={styles.demoBody}>
        {open && <MatchDetails match={match} plays={allPlays} player={player} />}
      </div>
    </li>
  )
}
