import { destinations } from '../config/destinations'
import { Button, type ButtonSize } from '../ui/Button'

interface PostButtonProps {
  posted: boolean
  onToggle: () => void
  size?: ButtonSize
  block?: boolean
}

/** Posts a video to the community, or takes it back. */
export function PostButton({ posted, onToggle, size, block }: PostButtonProps) {
  const community = destinations.get('community')
  return (
    <Button aria-pressed={posted} size={size} block={block} onClick={onToggle}>
      {posted ? community.posted : community.post}
    </Button>
  )
}
