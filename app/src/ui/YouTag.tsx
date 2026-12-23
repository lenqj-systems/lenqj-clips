import styles from './YouTag.module.css'

/** "You", next to the player's own name among others. */
export function YouTag() {
  return <span className={styles.you}>You</span>
}
