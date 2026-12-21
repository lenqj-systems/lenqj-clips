import type { SlotProps } from '../../app/slots'
import { ButtonLink } from '../../ui/Button'
import { setupPath } from './videoRef'

/** "Edit video" beside Download under the player's own play or montage in the viewer. */
export default function EditVideoAction({ target }: SlotProps['videoActions']) {
  const to = setupPath(target.kind === 'play' ? { kind: 'play', playId: target.id } : { kind: 'montage', montageId: target.id })
  return (
    <ButtonLink to={to} variant="tonal" icon="cut">
      Edit video
    </ButtonLink>
  )
}
