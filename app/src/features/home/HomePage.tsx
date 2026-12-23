import { useId } from 'react'
import { pathTo, signInPath } from '../../app/features'
import { art } from '../../config/art'
import { games } from '../../config/games'
import { providers } from '../../config/providers'
import { offered } from '../../config/site'
import { useShowcase } from '../../data/hooks'
import { count, duration, list } from '../../domain/format'
import { mapName } from '../../domain/library'
import type { Showcase } from '../../domain/types'
import { Button, ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Keyline, Sheen } from '../../ui/Keyline'
import { LowerThird } from '../../ui/LowerThird'
import { Frame, Picture } from '../../ui/Picture'
import { Pill } from '../../ui/Pill'
import row from '../../ui/Sideways.module.css'
import { usePhone } from '../../ui/useMediaQuery'
import { useViewer } from '../../viewer/context'
import { playItem } from '../../viewer/items'
import { CommunitySections } from '../community/CommunitySections'
import styles from './HomePage.module.css'

/** The front door for visitors: the promise, one real demo's plays as proof, and what the community made. */
export default function HomePage() {
  return (
    <div className="page">
      <Hero />
      <CommunitySections />
    </div>
  )
}

/** The first step in one line, in what this build of the site can do. */
const START = offered('connect')
  ? 'Link Steam and new matches come in on their own.'
  : `Sign in with ${list(providers.list().map((provider) => provider.name))} to start.`

function Hero() {
  const headingId = useId()
  const { data, loading } = useShowcase()
  const madeFor = list(games.list().map((game) => game.shortName))

  return (
    <section aria-labelledby={headingId} className={styles.hero}>
      <div className={styles.pitch}>
        <h1 id={headingId} className={cx('t-display', styles.title)}>
          <span className={styles.line}>Upload a demo.</span> <span className={styles.line}>Get your best plays.</span>
        </h1>
        <p className={styles.lede}>We find your best rounds and cut them into clips and a montage. Your stats come with them.</p>
        <div className={styles.actions}>
          <ButtonLink to={signInPath(pathTo('plays'))} variant="next" size="lg" icon="upload">
            Upload a demo
          </ButtonLink>
          <ButtonLink to="#clips" size="lg">
            Watch clips
          </ButtonLink>
        </div>
        <p className={styles.note}>
          Made for {madeFor}. {START}
        </p>
      </div>
      {data ? <Proof showcase={data} /> : <Place waiting={loading} />}
    </section>
  )
}

/** Where the plays go: kept free while they load, and a still of the game until a player has posted enough of a demo. */
function Place({ waiting }: { waiting: boolean }) {
  return (
    <div className={styles.showcase}>
      <Frame ratio="5 / 4" radius="var(--r-frame)" className={cx(waiting && styles.waiting)}>
        {waiting ? null : <Picture picture={art.home} alt="" eager />}
      </Frame>
    </div>
  )
}

function Proof({ showcase }: { showcase: Showcase }) {
  const { player, match, plays } = showcase
  const viewer = useViewer()
  const phone = usePhone()
  const best = plays.find((play) => play.best) ?? plays[0]
  if (!best) return null

  const items = plays.map((play) => playItem(play, match, player, { kind: 'watch' }))
  const watch = (index: number) => viewer.open(items, index)
  const others = plays.filter((play) => play !== best)
  const behind = match.montage?.picture ?? others[0]?.picture
  const map = mapName(match.gameId, match.mapId)
  const bestItem = items[plays.indexOf(best)]

  return (
    <div className={styles.showcase}>
      <div className={styles.cards}>
        {behind && !phone && (
          <span aria-hidden="true" className={styles.behind}>
            <Keyline>
              <Frame ratio="16 / 9">
                <Picture picture={behind} alt="" />
              </Frame>
            </Keyline>
          </span>
        )}
        <button
          type="button"
          className={styles.best}
          onClick={() => watch(plays.indexOf(best))}
          aria-label={`Watch ${best.title}, ${player.name}'s best play, ${duration(best.durationSec)}`}
        >
          <Keyline best>
            <Frame ratio="16 / 9">
              <Picture picture={best.picture} alt="" eager />
              <Sheen />
              <Pill tone="bone" className={`${styles.corner} ${styles.left}`}>
                Best play
              </Pill>
              <Pill numeric className={`${styles.corner} ${styles.right}`}>
                {duration(best.durationSec)}
              </Pill>
              {bestItem && (
                <LowerThird
                  name={player.name}
                  avatar={player.avatar}
                  title={best.title}
                  facts={bestItem.band.facts}
                  size={phone ? 'md' : 'lg'}
                  className={styles.band}
                />
              )}
            </Frame>
          </Keyline>
        </button>
      </div>

      <div className={styles.summary}>
        <p>
          <strong>{count(plays.length, 'play', 'plays')}</strong>
          {match.montage ? ` and a ${duration(match.montage.durationSec)} montage` : ''} from one {map} demo
        </p>
        <Button variant="text" iconEnd="arrow" onClick={() => watch(0)}>
          Watch all {plays.length}
        </Button>
      </div>

      <ul className={cx(styles.strip, row.cards)} aria-label={`More plays from the ${map} demo`}>
        {others.map((play) => (
          <li key={play.id}>
            <button
              type="button"
              className={styles.stripItem}
              onClick={() => watch(plays.indexOf(play))}
              aria-label={`Watch ${play.title}, round ${play.round}`}
            >
              <Frame ratio="16 / 10" radius="var(--r-md)">
                <Picture picture={play.picture} alt="" />
              </Frame>
              <span className={styles.stripLabel} aria-hidden="true">
                <b>{play.tag}</b>
                <span className="num">R{play.round}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
