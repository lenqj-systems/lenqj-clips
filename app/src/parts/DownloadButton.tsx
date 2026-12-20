import { formatsFirstFor } from '../config/formats'
import { useAdapter } from '../data/hooks'
import type { DownloadTarget } from '../domain/types'
import { Button, type ButtonSize, type ButtonVariant } from '../ui/Button'
import { Menu } from '../ui/Menu'
import { useNotice } from '../ui/notice'
import { usePhone } from '../ui/useMediaQuery'

interface DownloadButtonProps {
  target: DownloadTarget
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
export function DownloadButton({ target, variant = 'next', size, block, align }: DownloadButtonProps) {
  const adapter = useAdapter()
  const phone = usePhone()
  const notice = useNotice()

  const items = formatsFirstFor(phone).map((format) => ({
    id: format.id,
    label: format.label,
    detail: format.use,
    onSelect: () => {
      adapter.requestDownload(target, format.id).then(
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
        <Button {...props} variant={variant} size={size} block={block} icon="download" iconEnd="down">
          Download
        </Button>
      )}
    />
  )
}
