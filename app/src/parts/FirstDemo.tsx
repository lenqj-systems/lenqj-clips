import { useUpload } from '../app/upload'
import { DropZone } from './DropZone'
import { useFileDrop } from './useFileDrop'

/** A page with nothing to show before the player's first demo: the one thing to do, and a line on what comes of it. */
export function FirstDemo({ line }: { line: string }) {
  const { upload } = useUpload()
  return <DropZone dragging={useFileDrop(upload)} first={line} />
}
