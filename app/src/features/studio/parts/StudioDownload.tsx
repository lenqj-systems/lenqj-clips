import { formatsFirstFor } from '../../../config/formats'
import { useAdapter } from '../../../data/hooks'
import type { VideoRef } from '../../../domain/studio'
import { Button } from '../../../ui/Button'
import { Menu } from '../../../ui/Menu'
import { useNotice } from '../../../ui/notice'
import { usePhone } from '../../../ui/useMediaQuery'

function save(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.click()
}

/**
 * Download a video made in Studio, in the shape the screen suits first. The shared DownloadButton
 * takes plays and montages only; this asks Studio for its own videos.
 */
export function StudioDownload({ videoRef, align = 'end' }: { videoRef: VideoRef; align?: 'start' | 'end' }) {
  const adapter = useAdapter()
  const phone = usePhone()
  const notice = useNotice()
  const items = formatsFirstFor(phone).map((format) => ({
    id: format.id,
    label: format.label,
    detail: format.use,
    onSelect: () => {
      adapter.studio.requestVideoDownload(videoRef, format.id).then(
        (result) => (result.kind === 'ready' ? save(result.url) : notice('Sample content: no file to download.')),
        () => notice('The download didn’t start. Try again.'),
      )
    },
  }))
  return (
    <Menu
      label="Download"
      items={items}
      align={align}
      trigger={(props) => (
        <Button {...props} variant="next" size="lg" block icon="download" iconEnd="down">
          Download
        </Button>
      )}
    />
  )
}
