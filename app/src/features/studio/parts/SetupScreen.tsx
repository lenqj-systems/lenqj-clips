import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { pathTo } from '../../../app/features'
import { useSessionState } from '../../../app/session'
import { usePageTitle } from '../../../app/usePageTitle'
import { formats } from '../../../config/formats'
import { useAdapter, useLibrary } from '../../../data/hooks'
import { duration } from '../../../domain/format'
import {
  ADVANCED_GROUPS,
  DEFAULT_SETTINGS,
  LOOKS,
  STYLES,
  type SettingGroup,
  type StudioVideo,
  TUNE_GROUPS,
  TUNE_NAMES,
  type VideoRef,
  type VideoSettings,
  advancedNote,
  advancedSummary,
  lengthWith,
  sameAdvanced,
  sameSettings,
  styleOf,
  tuneSummary,
  withSetting,
} from '../../../domain/studio'
import type { Player } from '../../../domain/types'
import { Missing } from '../../../parts/Missing'
import { PageMessage } from '../../../parts/PageMessage'
import { useFailed } from '../../../parts/useFailed'
import { BackLink } from '../../../ui/BackLink'
import { IconButton } from '../../../ui/Button'
import { Chips } from '../../../ui/Chips'
import { cx } from '../../../ui/cx'
import { Dock } from '../../../ui/Dock'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Keyline } from '../../../ui/Keyline'
import { LowerThird } from '../../../ui/LowerThird'
import { PageHead } from '../../../ui/PageHead'
import { Frame, Picture } from '../../../ui/Picture'
import { usePhone } from '../../../ui/useMediaQuery'
import { useViewer } from '../../../viewer/context'
import { montageItem, ownMontageItem, playItem } from '../../../viewer/items'
import { useMontages, useVideo } from '../hooks'
import styles from '../Studio.module.css'
import { advancedPath, backOf, refFromSearch, setupPath } from '../videoRef'
import { MakeArea } from './MakeArea'
import parts from './parts.module.css'
import { SwitchRow } from '../../../ui/SwitchRow'

export type SetupLevel = 'setup' | 'advanced'

const LABELS: Record<VideoRef['kind'], { make: string; making: string; ready: string }> = {
  play: { make: 'Make the video', making: 'Making your video', ready: 'Updated. Your new version is ready to download.' },
  montage: { make: 'Make the video', making: 'Making your video', ready: 'Updated. Your new version is ready to download.' },
  edit: { make: 'Make this edit', making: 'Making your edit', ready: 'Your edit is ready' },
  mix: { make: 'Make the montage', making: 'Making your montage', ready: 'Your montage is ready' },
  cut: { make: 'Make the video', making: 'Making your video', ready: 'Your video is ready' },
}

/** Set up the video: style first, Fine-tune, then camera, sound and skins. */
export function SetupScreen({ level }: { level: SetupLevel }) {
  const [params] = useSearchParams()
  const { session } = useSessionState()
  const ref = refFromSearch(params)
  const video = useVideo(ref)
  usePageTitle(video.data?.title)

  if (!session) return null
  if (!video.data) {
    if (ref && (video.loading || video.error !== undefined)) return <Missing waiting={video.loading} error={video.error} retry={video.retry} />
    return <PageMessage title="Nothing to set up" line="Pick a play, an edit or a montage first" next={{ to: pathTo('studio'), label: 'Go to Studio' }} />
  }
  return <Setup key={params.toString()} video={video.data} level={level} tune={params.has('tune')} player={session.player} />
}

function Setup({ video, level, tune, player }: { video: StudioVideo; level: SetupLevel; tune: boolean; player: Player }) {
  const adapter = useAdapter()
  const failed = useFailed()
  const phone = usePhone()
  const navigate = useNavigate()
  const viewer = useViewer()
  const library = useLibrary()
  const [settings, setSettings] = useState(video.settings)
  const [every, setEvery] = useState(video.everyVideo)
  const ref = video.ref
  const labels = LABELS[ref.kind]
  const montages = useMontages()
  const own = ref.kind === 'montage' ? montages.data?.find((montage) => montage.id === ref.montageId) : undefined
  const back = own ? { to: pathTo('studio-montages'), label: 'Your montages' } : backOf(ref, video.title)
  const length = lengthWith(settings, video.baseSec, video.kills)

  const save = (next: VideoSettings, nextEvery = every) => {
    setSettings(next)
    setEvery(nextEvery)
    adapter.studio.saveVideo(ref, next, nextEvery).catch(failed('That didn’t save. Try again.'))
  }
  const change = (group: SettingGroup, value: string) => save(withSetting(settings, group.key, value))
  const current = styleOf(settings)
  const changedFromMade = video.made ? !sameSettings(settings, video.made) : false

  const watch = (() => {
    if (own) return () => viewer.open([ownMontageItem(own, player)], 0)
    const data = library.data
    if (!data) return undefined
    if (ref.kind === 'play') {
      const play = data.plays[ref.playId]
      const match = play && data.matches.find((m) => m.id === play.matchId)
      return play ? () => viewer.open([playItem(play, match, player)], 0) : undefined
    }
    if (ref.kind === 'montage') {
      const match = data.matches.find((m) => m.montage?.id === ref.montageId)
      const item = match && montageItem(match, player)
      return item ? () => viewer.open([item], 0) : undefined
    }
    return undefined
  })()

  /** Settings with their choices: stacked, or (`rows`, on a wide screen) a setting a line. */
  const groupsOf = (groups: readonly SettingGroup[], rows = false) => (
    <div className={rows ? styles.rows : styles.groups}>
      {groups.map((group) => (
        <div key={group.key} className={rows ? styles.row : undefined}>
          <p className={rows ? styles.rowName : styles.groupName}>{group.name}</p>
          <Chips
            label={group.name}
            options={group.options}
            value={settings[group.key]}
            onChange={(value) => change(group, value)}
            scroll={phone && !rows}
            className={rows ? styles.smallChips : undefined}
          />
          {group.key === 'skins' && (
            <Link to={pathTo('studio-loadout') ?? '/'} className={cx(parts.textButton, styles.groupLink)}>
              Edit your loadout
              <Icon name="arrow" size="sm" />
            </Link>
          )}
        </div>
      ))}
    </div>
  )

  const make = (
    <MakeArea
      video={video}
      settings={settings}
      makeLabel={labels.make}
      makingLabel={labels.making}
      readyNote={labels.ready}
      beforeMake={() => adapter.studio.saveVideo(ref, settings, every)}
    />
  )

  const reset = changedFromMade ? (
    <button type="button" className={parts.textButton} onClick={() => video.made && save(video.made)}>
      <Icon name="reset" size="sm" />
      Undo changes
    </button>
  ) : current !== 'clean' || !sameAdvanced(settings) ? (
    <button type="button" className={parts.textButton} onClick={() => save(DEFAULT_SETTINGS)}>
      <Icon name="reset" size="sm" />
      Reset to Clean
    </button>
  ) : null

  let panel
  if (level === 'advanced') {
    panel = (
      <>
        <div>
          <BackLink to={setupPath(ref, true)} label="Fine-tune" className={parts.panelBack} />
          <h2 className={parts.panelTitle}>Camera, sound and skins</h2>
        </div>
        {groupsOf(ADVANCED_GROUPS, !phone)}
      </>
    )
  } else if (tune) {
    panel = (
      <>
        <div>
          <BackLink to={setupPath(ref)} label="Styles" replace className={parts.panelBack} />
          <h2 className={parts.panelTitle}>Fine-tune</h2>
        </div>
        {groupsOf(TUNE_GROUPS)}
        <Link to={advancedPath(ref)} className={styles.tuneRow} data-on={!sameAdvanced(settings)}>
          <span className={parts.rowText}>
            <span className={parts.optionTitle}>Camera, sound and skins</span>
            <span className={parts.optionNote}>{advancedSummary(settings)}</span>
          </span>
          <Icon name="next" size="sm" />
        </Link>
      </>
    )
  } else {
    panel = (
      <>
        <h2 className={parts.panelTitle}>Style</h2>
        <div role="radiogroup" aria-label="Style" className={styles.styleList}>
          {STYLES.map((style) => {
            const on = current === style.id
            return (
              <button
                key={style.id}
                type="button"
                role="radio"
                aria-checked={on}
                className={styles.styleButton}
                onClick={() => save({ ...settings, ...style.settings })}
              >
                <span className={cx(styles.styleThumb, styles[`look-${style.settings.look}`])}>
                  <Frame ratio="16 / 9" radius={8}>
                    <Picture picture={video.picture} alt="" />
                  </Frame>
                </span>
                <span className={parts.rowText}>
                  <span className={parts.optionTitle}>{style.name}</span>
                  <span className={parts.optionNote}>{style.line}</span>
                </span>
                <span className={styles.radio} aria-hidden="true">
                  {on && <Icon name="check" size="sm" />}
                </span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className={styles.tuneRow}
          data-on={!current}
          onClick={() => navigate(setupPath(ref, true), { replace: true })}
        >
          <span className={parts.rowText}>
            <span className={parts.optionTitle}>{current ? 'Fine-tune' : 'Your own mix'}</span>
            <span className={parts.optionNote}>{TUNE_NAMES}</span>
          </span>
          <Icon name="next" size="sm" />
        </button>
        <div>
          <p className={styles.sectionLabel}>
            Formats <span>{duration(length)} each</span>
          </p>
          <div className={styles.formats}>
            {formats.list().map((format) => (
              <span key={format.id} className={styles.format}>
                <span className={format.aspect > 1 ? styles.formatWide : styles.formatTall}>
                  <Frame ratio={format.aspect > 1 ? '16 / 9' : '9 / 16'} radius={6}>
                    <Picture picture={video.picture} alt="" />
                  </Frame>
                </span>
                <span className={styles.formatText}>
                  <strong>{format.label}</strong>
                  {format.use}
                </span>
              </span>
            ))}
          </div>
        </div>
      </>
    )
  }

  const note = level === 'advanced' || tune ? advancedNote(settings) : ''

  return (
    <div className="page">
      <PageHead title={video.title} back={back}>
        <Facts facts={video.facts} />
      </PageHead>

      <div className={cx(styles.split, styles.split400)}>
        <div className={styles.main}>
          <Preview video={video} settings={settings} player={player} />
          <div className={styles.player}>
            {watch && <IconButton icon="play" label={`Watch ${video.title}`} className={styles.playButton} onClick={watch} />}
            <span className={styles.rail} aria-hidden="true">
              {Array.from({ length: Math.min(video.kills, 12) }, (_, i) => (
                <span key={i} className={styles.railTick} style={{ left: `${((i + 1) / (Math.min(video.kills, 12) + 1)) * 100}%` }} />
              ))}
            </span>
            <span className="muted">0:00 / {duration(length)}</span>
          </div>
          {note && <p className={parts.note}>{note}</p>}
          <section aria-labelledby="colour-title">
            <h2 id="colour-title" className={styles.sectionLabel}>
              Colour
            </h2>
            <div className={styles.looks}>
              {LOOKS.map((look) => (
                <button
                  key={look.id}
                  type="button"
                  className={cx(styles.lookButton, styles[`look-${look.id}`])}
                  aria-pressed={settings.look === look.id}
                  onClick={() => save({ ...settings, look: look.id })}
                >
                  <span className={styles.lookFrame}>
                    <Frame ratio="16 / 9" radius="var(--r-md)">
                      <Picture picture={video.picture} alt="" />
                    </Frame>
                  </span>
                  {look.name}
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className={styles.aside} aria-label="Video settings">
          <section className={parts.panel}>
            {panel}
            <SwitchRow
              label="Use for every video"
              note={every ? 'New plays and montages get these too' : 'Only this video'}
              on={every}
              onChange={(on) => save(settings, on)}
            />
            {!phone && make}
            {reset}
          </section>
        </aside>
      </div>
      {phone && <Dock label="Make the video">{make}</Dock>}
    </div>
  )
}

/** The frame with what the look puts on it: kill feed, crosshair, HUD, nameplate and colour. */
function Preview({ video, settings, player }: { video: StudioVideo; settings: VideoSettings; player: Player }) {
  const feed = settings.feed === 'off' ? [] : video.feed.slice(0, 4)
  return (
    <div className={cx(styles.preview, styles[`look-${settings.look}`])} role="img" aria-label={`Preview: ${video.title}. ${tuneSummary(settings)}.`}>
      <Keyline>
        <Frame ratio="16 / 9">
          <Picture picture={video.picture} alt="" eager />
          <span className={styles.frameLayers} aria-hidden="true">
            {feed.length > 0 && (
              <span className={styles.feed}>
                {feed.map((kill, i) => (
                  <span key={i} className={styles.feedLine} data-mine="true">
                    <span className={styles.feedT}>{player.name}</span>
                    <span className={styles.feedWeapon}>{kill.weapon}</span>
                    <span className={styles.feedCT}>{kill.victim}</span>
                  </span>
                ))}
              </span>
            )}
            {settings.cross !== 'none' && (
              <svg className={styles.cross} viewBox="0 0 22 22" fill="currentColor">
                {settings.cross === 'mine' ? (
                  <>
                    <rect x="10" y="2" width="2" height="6" />
                    <rect x="10" y="14" width="2" height="6" />
                    <rect x="2" y="10" width="6" height="2" />
                    <rect x="14" y="10" width="6" height="2" />
                  </>
                ) : (
                  <circle cx="11" cy="11" r="2" />
                )}
              </svg>
            )}
            {settings.plate === 'on' && (
              <LowerThird className={styles.plate} name={player.name} avatar={player.avatar} title={video.title} facts={video.plate} size="md" animate={false} />
            )}
            {settings.hud !== 'off' && (
              <span className={styles.hud}>
                <span className={styles.hudPair}>
                  + 100
                  {settings.hud === 'all' && <span className={styles.hudSmall}>100</span>}
                </span>
                <span>
                  30 <span className={styles.hudSmall}>/ 90</span>
                </span>
              </span>
            )}
          </span>
        </Frame>
      </Keyline>
    </div>
  )
}
