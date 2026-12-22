import { destinations } from '../config/destinations'
import { Button, type ButtonSize } from '../ui/Button'

interface PostButtonProps {
  posted: boolean
  onToggle: () => void
  size?: ButtonSize
  block?: boolean
  /** Says only "Post", where there is no room for more. */
  short?: boolean
}

/** Posts a video to the community, or takes it back. */
export function PostButton({ posted, onToggle, size, block, short = false }: PostButtonProps) {
  const community = destinations.get('community')
  const post = (short && community.postShort) || community.post
  return (
    <Button aria-pressed={posted} aria-label={posted ? undefined : community.post} size={size} block={block} onClick={onToggle}>
      {posted ? community.posted : post}
    </Button>
  )
}
