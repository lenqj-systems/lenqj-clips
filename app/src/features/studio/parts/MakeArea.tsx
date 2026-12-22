import { type ReactNode, useState } from 'react'
import { useAdapter } from '../../../data/hooks'
import { videosLeft } from '../../../domain/plan'
import { type StudioVideo, type VideoSettings, sameSettings } from '../../../domain/studio'
import { DownloadMenu } from '../../../parts/DownloadButton'
import { useFailed } from '../../../parts/useFailed'
import { Button } from '../../../ui/Button'
import { Progress } from '../../../ui/Progress'
import { usePlan } from '../../premium/hooks'
import { LimitPanel } from './LimitPanel'
import styles from './parts.module.css'

interface MakeAreaProps {
  video: StudioVideo
  /** The look on screen, when it is not saved yet. */
  settings?: VideoSettings
  /** Making it: "Make this edit", "Make the montage". */
  makeLabel: string
  /** Making it again once what is in it changed: "Make it again". */
  againLabel?: string
  /** While it is being made: "Making your edit". */
  makingLabel: string
  /** Once a make finishes: "Your edit is ready." */
  readyNote: string
  /** Why it can't be made yet, shown on the disabled button: "2 plays short". */
  blocked?: string
  /** Saves what the screen has changed before making. */
  beforeMake?: () => Promise<void>
  /** Beside Download once the video is ready: "Change the look". */
  extra?: ReactNode
}

/** Make → making → Download, and the limit when the month's free videos are used up. */
export function MakeArea({ video, settings = video.settings, makeLabel, againLabel, makingLabel, readyNote, blocked, beforeMake, extra }: MakeAreaProps) {
  const adapter = useAdapter()
  const failed = useFailed()
  const { data: plan } = usePlan()
  const [limit, setLimit] = useState<string>()
  const [made, setMade] = useState(false)
  const [busy, setBusy] = useState(false)

  const changed = video.made ? !sameSettings(settings, video.made) : true
  const ready = video.job.state === 'ready' && !changed

  const make = async () => {
    setBusy(true)
    try {
      await beforeMake?.()
      const result = await adapter.studio.makeVideo(video.ref)
      if (result.kind === 'limit') setLimit(result.nextFree)
      else setMade(true)
    } catch (error) {
      failed('That didn’t start. Try again.')(error)
    } finally {
      setBusy(false)
    }
  }

  if (video.job.state === 'making') {
    return (
      <div className={styles.make}>
        <Progress label={makingLabel} value={video.job.progress} />
        <Button variant="tonal" block onClick={() => void adapter.studio.cancelVideo(video.ref)}>
          Cancel
        </Button>
      </div>
    )
  }

  if (ready) {
    return (
      <div className={styles.make}>
        <DownloadMenu ask={(format) => adapter.studio.requestVideoDownload(video.ref, format)} size="lg" block align="end" />
        {extra}
        <p role="status" className={styles.note}>
          {made ? readyNote : ''}
        </p>
      </div>
    )
  }

  // A new video with none of the month's left: the limit instead of a button that can't work.
  const noneLeft = plan !== undefined && videosLeft(plan) === 0 && !video.made
  if (plan && (noneLeft || limit || video.later)) {
    return <LimitPanel videoRef={video.ref} nextFree={limit ?? plan.nextVideos} later={video.later} />
  }

  return (
    <div className={styles.make}>
      <Button variant="next" size="lg" block disabled={Boolean(blocked) || busy} onClick={() => void make()}>
        {blocked ?? (video.made && againLabel ? againLabel : makeLabel)}
      </Button>
    </div>
  )
}
