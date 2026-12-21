import { useEffect, useState, type CSSProperties } from 'react'
import { duration } from '../../../domain/format'
import type { Picture as PictureData } from '../../../domain/types'
import { Icon } from '../../../ui/Icon'
import { LowerThird } from '../../../ui/LowerThird'
import { Picture } from '../../../ui/Picture'
import { Pill } from '../../../ui/Pill'
import { usePhone } from '../../../ui/useMediaQuery'
import styles from './PlayStage.module.css'

const TICK_MS = 100

interface PlayStageProps {
  picture: PictureData
  name: string
  avatar?: PictureData | undefined
  title: string
  meta: string
  durationSec: number
}

/**
 * A video on a page, still until it is played: 16:9 on a computer, 9:16 on a phone. Sample content
 * has no video yet, so the frame stands in and the red line runs for the video's length.
 */
export function PlayStage({ picture, name, avatar, title, meta, durationSec }: PlayStageProps) {
  const phone = usePhone()
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const ended = elapsed >= durationSec
  const running = playing && !ended

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setElapsed((was) => Math.min(durationSec, was + TICK_MS / 1000)), TICK_MS)
    return () => window.clearInterval(timer)
  }, [running, durationSec])

  const toggle = () => {
    if (ended) {
      setElapsed(0)
      setPlaying(true)
    } else setPlaying((was) => !was)
  }

  return (
    <div className={styles.stage} data-playing={running} style={{ '--length': `${durationSec}s` } as CSSProperties}>
      <span className={styles.zoom}>
        <Picture picture={picture} alt="" eager />
      </span>
      <button type="button" className={styles.surface} aria-label={running ? 'Pause' : 'Play'} onClick={toggle} />
      <span aria-hidden="true" className={styles.play} data-shown={!running}>
        <Icon name={running ? 'pause' : 'play'} size={phone ? 24 : 20} />
      </span>
      <LowerThird name={name} avatar={avatar} title={title} meta={meta} size={phone ? 'md' : 'lg'} className={styles.band} />
      <Pill numeric className={styles.duration}>
        {duration(durationSec)}
      </Pill>
      <span aria-hidden="true" className={styles.progress}>
        <span className={styles.bar} style={{ transform: `scaleX(${Math.min(1, elapsed / durationSec)})` }} />
      </span>
    </div>
  )
}
