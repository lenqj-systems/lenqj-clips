import { useSessionState } from '../../app/session'
import { useLibrary } from '../../data/hooks'
import { known } from '../../domain/format'
import { matchTitle } from '../../domain/library'
import { DidNotLoad } from '../../parts/DidNotLoad'
import { cx } from '../../ui/cx'
import { usePhone } from '../../ui/useMediaQuery'
import { placementAdvice } from './aim'
import { AIM_MEASURES } from './measures'
import aimStyles from './parts/Aim.module.css'
import { CrosshairTarget } from './parts/CrosshairTarget'
import panel from './parts/Panel.module.css'
import { PlayGrid, TitleLine } from './parts/PlayGrid'
import { ReactionHistogram } from './parts/ReactionHistogram'
import { Tiles, type Tile } from '../../ui/Tiles'
import { StatsEmpty, StatsFrame } from './StatsFrame'
import { useAim, useStatsGame } from './useStats'

/** Aim: how fast the player reacts, where their crosshair sits, and the plays where they were quickest. */
export default function StatsAimPage() {
  const { session } = useSessionState()
  const game = useStatsGame()
  const aim = useAim(game)
  const library = useLibrary()
  const phone = usePhone()

  const body = () => {
    if (aim.error !== undefined && !aim.data) return <DidNotLoad what="Your aim" retry={aim.retry} />
    if (aim.loading || library.loading || !library.data || !session) return null
    const data = aim.data
    if (!data) return <StatsEmpty />

    const lib = library.data
    const tiles: Tile[] = data.measures.map(({ id, value, previous }) => {
      const measure = AIM_MEASURES[id]
      const delta = previous === undefined ? undefined : value - previous
      return {
        label: measure.label,
        value: measure.format(value),
        ...(delta === undefined ? {} : { change: { text: measure.change(delta), up: delta >= 0 } }),
      }
    })
    const reaction = new Map(data.fastest.map((entry) => [entry.playId, entry.reactionMs]))
    const fastest = data.fastest.flatMap((entry) => lib.plays[entry.playId] ?? [])
    const marks = data.placement.marks

    return (
      <>
        <Tiles
          tiles={tiles}
          phoneColumns={2}
          caption={data.changeSize ? `Change: your last ${data.changeSize} matches against the ${data.changeSize} before` : undefined}
        />
        <div className={aimStyles.row}>
          <section aria-labelledby="stats-reaction" className={cx(panel.panel, aimStyles.reaction)}>
            <h2 id="stats-reaction" className={panel.title}>
              Reaction time
            </h2>
            <p className={cx(panel.sub, 'num')}>From first sight to first damage, over {data.duels} duels</p>
            <ReactionHistogram bins={data.reactionBins} medianMs={data.medianMs} />
          </section>
          <section aria-labelledby="stats-placement" className={cx(panel.panel, aimStyles.placement)}>
            <h2 id="stats-placement" className={panel.title}>
              Crosshair placement
            </h2>
            <p className={panel.sub}>Where enemies show up around your crosshair</p>
            <CrosshairTarget marks={marks} medianDegrees={data.placement.medianDegrees} />
            <p className={aimStyles.insight}>{placementAdvice(marks)}</p>
          </section>
        </div>
        {fastest.length > 0 && (
          <section aria-labelledby="stats-fastest" className={aimStyles.fastest}>
            <TitleLine id="stats-fastest" title="Your fastest">
              {!phone && 'Plays where you reacted quickest'}
            </TitleLine>
            <div className={aimStyles.grid}>
              <PlayGrid
                plays={fastest}
                library={lib}
                player={session.player}
                label="Your fastest"
                facts={(play) => {
                  const ms = reaction.get(play.id)
                  const match = lib.matches.find((m) => m.id === play.matchId)
                  return known(ms !== undefined && `${ms} ms`, match && matchTitle(match))
                }}
              />
            </div>
          </section>
        )}
      </>
    )
  }

  return <StatsFrame title="Aim">{body()}</StatsFrame>
}
