import { useState, type KeyboardEvent } from 'react'
import { pathTo } from '../../app/features'
import type { SlotProps } from '../../app/slots'
import { count } from '../../domain/format'
import { CommentField, CommentList } from '../../parts/Comments'
import { RepButton } from '../../parts/RepButton'
import { Button, ButtonLink } from '../../ui/Button'
import { Sheet } from '../../ui/Sheet'
import { usePhone } from '../../ui/useMediaQuery'
import styles from './ClipActions.module.css'
import { clipIdOf } from './parts/useOpenClips'
import { useClipThread } from './useSocial'

/**
 * Beside Follow under a community clip in the viewer: +rep, and the comments. On a computer the
 * comments live on the clip's page; on a phone they rise in a sheet with the field at its foot.
 */
export default function ClipActions({ item }: SlotProps['clipActions']) {
  const clipId = clipIdOf(item)
  const { data } = useClipThread(clipId)
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  if (!clipId || !data) return null

  const n = data.comments.length
  const said = n ? count(n, 'comment') : 'Comments'
  const rep = <RepButton clip={data.clip} given={data.repGiven} />

  if (!phone) {
    const page = pathTo('clip', { clipId })
    return (
      <>
        {rep}
        {page && (
          <ButtonLink to={`${page}#comments`} icon="comment">
            {n ? said : 'Comment'}
          </ButtonLink>
        )}
      </>
    )
  }

  // Keys pressed in the sheet stay there: the arrows do not move the viewer behind it.
  const keepKeys = (event: KeyboardEvent) => {
    if (event.key.startsWith('Arrow')) event.stopPropagation()
  }

  return (
    <>
      {rep}
      <Button icon="comment" aria-label={n ? `${said}, open them` : 'Comment'} onClick={() => setOpen(true)}>
        <span className="num">{n || ''}</span>
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={n ? said : 'No comments yet.'}>
        <div className={styles.sheet} onKeyDown={keepKeys}>
          <CommentList comments={data.comments} />
          <CommentField videoId={clipId} className={styles.field} />
        </div>
      </Sheet>
    </>
  )
}
