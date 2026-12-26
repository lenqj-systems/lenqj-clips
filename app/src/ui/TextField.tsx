import { useId, type ComponentProps } from 'react'
import { cx } from './cx'
import styles from './TextField.module.css'

/** One line to write in, the same everywhere: on the ground colour, in a hairline that turns to ink with the focus. */
export function TextInput({ type = 'text', className, ...rest }: ComponentProps<'input'>) {
  return <input type={type} className={cx(styles.input, className)} {...rest} />
}

/** The same with its name above it. What else is passed goes to the input. */
export function TextField({ label, ...input }: Omit<ComponentProps<'input'>, 'id'> & { label: string }) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <TextInput id={id} {...input} />
    </div>
  )
}
