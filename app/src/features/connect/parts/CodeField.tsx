import { useId, type Ref } from 'react'
import { Icon } from '../../../ui/Icon'
import styles from './CodeField.module.css'

interface CodeFieldProps {
  /** Its place in the steps: 1, 2. */
  step: number
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  /** The one plain sentence under the field when something is wrong with the code. */
  problem?: string | undefined
  disabled?: boolean
  ref?: Ref<HTMLInputElement>
}

/** A numbered field for a code the player copies from another site and pastes here. */
export function CodeField({ step, label, placeholder, value, onChange, problem, disabled, ref }: CodeFieldProps) {
  const inputId = useId()
  const messageId = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        <span aria-hidden="true" className={`${styles.step} num`}>
          {step}
        </span>
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        type="text"
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="characters"
        disabled={disabled}
        aria-invalid={problem ? true : undefined}
        aria-describedby={messageId}
        className={styles.input}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={messageId} className={styles.message}>
        {problem && (
          <>
            <Icon name="warn" size={15} />
            {problem}
          </>
        )}
      </p>
    </div>
  )
}
