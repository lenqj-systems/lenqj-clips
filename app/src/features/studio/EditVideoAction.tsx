import type { SlotProps } from '../../app/slots'
import { ButtonLink, IconLink } from '../../ui/Button'
import { usePhone } from '../../ui/useMediaQuery'
import { setupPath } from './videoRef'

/** "Edit video" beside Download under the player's own play or montage in the viewer. */
export default function EditVideoAction({ target }: SlotProps['videoActions']) {
  const phone = usePhone()
  const to = setupPath(target.kind === 'play' ? { kind: 'play', playId: target.id } : { kind: 'montage', montageId: target.id })
  if (phone) return <IconLink to={to} icon="cut" label="Edit video" />
  return (
    <ButtonLink to={to} variant="tonal" icon="cut">
      Edit video
    </ButtonLink>
  )
}
