import styles from './parts.module.css'

interface WaveformProps {
  /** Loudness, 0 to 1. */
  wave: readonly number[]
  /** The spots of the track's plays, each filled or not. */
  marks: readonly { filled: boolean; label: string }[]
  selected: number
  onSelect: (index: number) => void
}

/** The track as bars, with a numbered mark where each play comes in. */
export function Waveform({ wave, marks, selected, onSelect }: WaveformProps) {
  const at = (i: number) => `${((i + 0.5) / marks.length) * 100}%`
  return (
    <div className={styles.wave}>
      <div aria-hidden="true" className={styles.bars}>
        {wave.map((level, i) => (
          <span key={i} className={styles.bar} style={{ height: `${Math.round(level * 100)}%` }} />
        ))}
        {marks.map((mark, i) => (
          <span key={i} className={styles.markLine} style={{ left: at(i) }} data-empty={!mark.filled} data-on={i === selected} />
        ))}
      </div>
      <div className={styles.marks} role="group" aria-label="Spots on the track">
        {marks.map((mark, i) => (
          <button
            key={i}
            type="button"
            className={styles.mark}
            style={{ left: at(i) }}
            aria-pressed={i === selected}
            aria-label={mark.label}
            onClick={() => onSelect(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
