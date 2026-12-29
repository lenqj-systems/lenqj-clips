import { useUpload } from '../../../app/upload'
import { Button } from '../../../ui/Button'
import { Empty } from '../../../ui/Empty'

/** Before the team's first match: what comes of one, and the way to bring it in. */
export function FirstMatch({ line }: { line: string }) {
  const upload = useUpload()
  return (
    <Empty line={line}>
      <Button variant="next" icon="upload" onClick={upload.pick}>
        Upload a demo
      </Button>
    </Empty>
  )
}
