import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEventHandler,
  type ReactNode,
  type Ref,
} from 'react'
import { formatsFirstFor } from '../config/formats'
import { useAdapter } from '../data/hooks'
import { duration } from '../domain/format'
import type { Picture as PictureData, VideoFiles } from '../domain/types'
import { Button, IconButton } from '../ui/Button'
import { cx } from '../ui/cx'
import { Icon } from '../ui/Icon'
import { LowerThird } from '../ui/LowerThird'
import { Picture } from '../ui/Picture'
import { Pill } from '../ui/Pill'
import { usePhone } from '../ui/useMediaQuery'
import { useRemembered } from '../ui/useRemembered'
import styles from './VideoStage.module.css'

/** How long the name band stays once a video runs. */
const BAND_SEC = 4
/** How long the controls stay after the pointer rests. */
const AWAKE_MS = 2_500
const TICK_MS = 100
/** One press of an arrow key on the line. */
const ARROW_SEC = 2
const SOUND = ['on', 'off'] as const

interface VideoStageProps {
  video?: VideoFiles | undefined
  /** The frame it opens on. */
  picture: PictureData
  durationSec: number
  /** The broadcast band: who, what, and what else there is to say. */
  band: Pick<ComponentProps<typeof LowerThird>, 'name' | 'avatar' | 'title' | 'facts' | 'as'>
  /** Runs as soon as it opens, for where opening it is asking for it. */
  autoPlay?: boolean
  /** Whether the band shows while the video stands still. Off where the page already says the same next to it. */
  bandAtRest?: boolean
  /** The public video it is, when watching it counts as a view. Nobody's own views count. */
  viewOf?: string | undefined
  /** Gives the stage its size, shape and corners. */
  className?: string
}

/** A video with the player's name on it, and a press anywhere to play or pause. The one player of the site. */
export function VideoStage(props: VideoStageProps) {
  const phone = usePhone()
  // Chosen once: a window that changes size does not start the video over in another shape.
  const [file] = useState(() => fileFor(props.video, phone))
  return file ? <Film {...props} file={file} phone={phone} /> : <StandIn {...props} phone={phone} />
}

interface File {
  src: string
  /** It has the stage's own shape. */
  fits: boolean
}

/** The file that suits the screen, or whichever there is. */
function fileFor(video: VideoFiles | undefined, phone: boolean): File | undefined {
  const shapes = formatsFirstFor(phone)
  const shape = shapes.find((format) => video?.[format.id])
  const src = shape && video?.[shape.id]
  return src ? { src, fits: shape === shapes[0] } : undefined
}

type Inner = VideoStageProps & { phone: boolean }

/** The band is there for the first seconds, and again whenever the video stands still. */
function isBandAway(running: boolean, at: number, atRest: boolean): boolean {
  return running ? at >= BAND_SEC : !atRest
}

/** Sample content has no video: its frame stands in, drifting, and the line runs for the video's length. */
function StandIn({ picture, durationSec, autoPlay = false, viewOf, bandAtRest = true, ...rest }: Inner) {
  const [playing, setPlaying] = useState(autoPlay)
  const [at, setAt] = useState(0)
  const ended = at >= durationSec
  const running = playing && !ended
  useView(running, viewOf)

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setAt((was) => Math.min(durationSec, was + TICK_MS / 1000)), TICK_MS)
    return () => window.clearInterval(timer)
  }, [running, durationSec])

  const toggle = () => {
    if (ended) {
      setAt(0)
      setPlaying(true)
    } else setPlaying((was) => !was)
  }

  return (
    <Stage
      {...rest}
      running={running}
      bandAway={isBandAway(running, at, bandAtRest)}
      time={duration(durationSec)}
      played={at / durationSec}
      length={durationSec}
      onToggle={toggle}
    >
      <span className={styles.still}>
        <Picture picture={picture} alt="" eager />
      </span>
    </Stage>
  )
}

/** The real thing: the file, the line to move along it, its sound, and the whole screen. */
function Film({ file, picture, durationSec, autoPlay = false, viewOf, bandAtRest = true, ...rest }: Inner & { file: File }) {
  const stage = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'still' | 'running' | 'broken'>('still')
  const [shown, setShown] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [at, setAt] = useState(0)
  const [length, setLength] = useState(durationSec)
  const [sound, setSound] = useRemembered('lenqj.sound', SOUND)
  const [awake, wake] = useAwake()
  const running = state === 'running'
  useView(running, viewOf)

  const play = () => {
    // A browser that wants a press first leaves it still, with Play over it.
    film.current?.play().catch(() => {})
  }

  useEffect(() => {
    const node = film.current
    if (!node) return
    node.src = file.src
    if (autoPlay) node.play().catch(() => {})
    return () => {
      // Stops the download as well: the next video wants the line for itself.
      node.removeAttribute('src')
      node.load()
    }
  }, [file.src, autoPlay])

  const toggle = () => {
    if (state === 'broken') {
      setState('still')
      film.current?.load()
      play()
    } else if (film.current?.paused) play()
    else film.current?.pause()
  }

  const moveTo = (seconds: number) => {
    const to = Math.min(length, Math.max(0, seconds))
    if (film.current) film.current.currentTime = to
    setAt(to)
  }

  // On the line the arrows move the video; anywhere else in the viewer they go to the next one.
  const onArrows = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? ARROW_SEC : event.key === 'ArrowLeft' ? -ARROW_SEC : 0
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    moveTo(at + step)
  }

  const time = `${duration(at)} / ${duration(length)}`

  return (
    <Stage
      {...rest}
      ref={stage}
      running={running}
      broken={state === 'broken'}
      busy={running && waiting}
      quiet={running && !awake}
      bandAway={isBandAway(running, at, bandAtRest)}
      time={at > 0 || running ? time : duration(length)}
      played={at / length}
      length={length}
      onToggle={toggle}
      onPointerMove={wake}
      line={
        <input
          type="range"
          aria-label="Place in the video"
          aria-valuetext={time}
          className={styles.seek}
          min={0}
          max={length}
          step={0.1}
          value={Math.min(at, length)}
          onChange={(event) => moveTo(event.target.valueAsNumber)}
          onKeyDown={onArrows}
        />
      }
      tools={
        <>
          <IconButton
            icon={sound === 'on' ? 'sound' : 'silent'}
            label={sound === 'on' ? 'Turn the sound off' : 'Turn the sound on'}
            onClick={() => setSound(sound === 'on' ? 'off' : 'on')}
          />
          {!rest.phone && document.fullscreenEnabled && (
            <IconButton icon="whole" label="Whole screen" onClick={() => toggleWholeScreen(stage.current)} />
          )}
        </>
      }
    >
      <Picture picture={picture} alt="" eager />
      <video
        ref={film}
        className={cx(styles.film, file.fits && styles.fits)}
        data-shown={shown}
        playsInline
        preload="metadata"
        muted={sound === 'off'}
        tabIndex={-1}
        onPlay={() => setState('running')}
        onPause={() => setState((was) => (was === 'running' ? 'still' : was))}
        onEnded={() => setState('still')}
        onError={() => setState('broken')}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => {
          setShown(true)
          setWaiting(false)
        }}
        onTimeUpdate={(event) => setAt(event.currentTarget.currentTime)}
        onDurationChange={(event) => {
          const { duration: known } = event.currentTarget
          if (Number.isFinite(known) && known > 0) setLength(known)
        }}
      />
    </Stage>
  )
}

interface StageProps extends Pick<Inner, 'band' | 'phone' | 'className'> {
  ref?: Ref<HTMLDivElement>
  running: boolean
  broken?: boolean
  /** Running, but the next frames are still on their way. */
  busy?: boolean
  /** Nothing over the picture but its line. */
  quiet?: boolean
  bandAway: boolean
  time: string
  /** 0 to 1. */
  played: number
  length: number
  onToggle: () => void
  onPointerMove?: PointerEventHandler
  /** What moves along the line, and the buttons beside Play. */
  line?: ReactNode
  tools?: ReactNode
  children: ReactNode
}

/** Everything over the picture, the same whether a film or its stand-in is under it. */
function Stage({
  ref,
  band,
  phone,
  className,
  running,
  broken = false,
  busy = false,
  quiet = false,
  bandAway,
  time,
  played,
  length,
  onToggle,
  onPointerMove,
  line,
  tools,
  children,
}: StageProps) {
  return (
    <div
      ref={ref}
      className={cx(styles.stage, className)}
      data-running={running}
      data-quiet={quiet}
      style={{ '--length': `${length}s` } as CSSProperties}
      onPointerMove={onPointerMove}
    >
      {children}
      {broken ? (
        <div role="alert" className={styles.broken}>
          <p>This video didn’t load.</p>
          <Button size="sm" onClick={onToggle}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <button type="button" className={styles.surface} aria-label={running ? 'Pause' : 'Play'} onClick={onToggle} />
          <span aria-hidden="true" className={styles.play}>
            <Icon name={running ? 'pause' : 'play'} size="lg" />
          </span>
          <LowerThird {...band} size={phone ? 'md' : 'lg'} className={cx(styles.band, bandAway && styles.away)} />
          <Pill numeric className={styles.time}>
            {time}
          </Pill>
        </>
      )}
      {tools && !broken && <div className={styles.tools}>{tools}</div>}
      <span className={styles.line} data-busy={busy}>
        <span aria-hidden="true" className={styles.played} style={{ transform: `scaleX(${Math.min(1, played)})` }} />
        {!broken && line}
      </span>
    </div>
  )
}

/** Counts one view the first time the video runs. */
function useView(running: boolean, videoId: string | undefined) {
  const adapter = useAdapter()
  const ran = useRef(false)
  useEffect(() => {
    if (!running || ran.current) return
    ran.current = true
    // A view that is not counted is nothing to stop a video for.
    if (videoId) adapter.countView(videoId).catch(() => {})
  }, [adapter, running, videoId])
}

/** True while the pointer moves over the stage and for a moment after. */
function useAwake() {
  const [awake, setAwake] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const wake = () => {
    setAwake(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAwake(false), AWAKE_MS)
  }
  return [awake, wake] as const
}

function toggleWholeScreen(stage: HTMLElement | null) {
  // Refused when the browser is busy leaving or entering it already: the next press works.
  void (document.fullscreenElement ? document.exitFullscreen() : stage?.requestFullscreen())?.catch(() => {})
}
