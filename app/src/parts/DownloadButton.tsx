import { formatsFirstFor } from '../config/formats'
import { useAdapter } from '../data/hooks'
import type { DownloadTarget, FormatId, VideoFiles } from '../domain/types'
import { Button, type ButtonSize, type ButtonVariant } from '../ui/Button'
import { Menu } from '../ui/Menu'
import { useNotice } from '../ui/notice'
import { usePhone } from '../ui/useMediaQuery'
import { useFailed } from './useFailed'

interface DownloadButtonProps {
  target: DownloadTarget
  /** The video's files, when they are known: only the shapes it has are offered. */
  video?: VideoFiles | undefined
  /** Red where downloading is the next step. */
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  align?: 'start' | 'end'
}

function save(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.click()
}

/** Download, in the shape the screen suits first: 9:16 on a phone, 16:9 on a computer. */
export function DownloadButton({ target, video, variant = 'next', size, block, align }: DownloadButtonProps) {
  const adapter = useAdapter()
  const phone = usePhone()
  const notice = useNotice()
  const failed = useFailed()

  const download = (format: FormatId) => {
    adapter.requestDownload(target, format).then(
      (result) => (result.kind === 'ready' ? save(result.url) : notice('Sample content: no file to download.')),
      failed('The download didn’t start. Try again.'),
    )
  }

  const shapes = formatsFirstFor(phone).filter((format) => !video || video[format.id])
  const [only, another] = shapes
  if (only && !another) {
    return (
      <Button variant={variant} size={size} block={block} icon="download" onClick={() => download(only.id)}>
        Download
      </Button>
    )
  }

  return (
    <Menu
      label="Download"
      items={shapes.map((format) => ({ id: format.id, label: format.label, detail: format.use, onSelect: () => download(format.id) }))}
      align={align}
      trigger={(props) => (
        <Button {...props} variant={variant} size={size} block={block} icon="download" iconEnd="down">
          Download
        </Button>
      )}
    />
  )
}
