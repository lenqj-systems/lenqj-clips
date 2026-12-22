import { Button } from '../ui/Button'
import styles from './DidNotLoad.module.css'

interface DidNotLoadProps {
  /** What is missing, as a sentence starts: "Your plays". */
  what: string
  retry: () => void
}

/** Stands where something did not load, with the way to ask for it again. */
export function DidNotLoad({ what, retry }: DidNotLoadProps) {
  return (
    <div role="alert" className={styles.wrap}>
      <p className="soft">{what} didn’t load.</p>
      <Button size="sm" onClick={retry}>
        Try again
      </Button>
    </div>
  )
}
