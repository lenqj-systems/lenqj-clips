import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import styles from './Button.module.css'
import { cx } from './cx'
import { Icon } from './Icon'
import type { IconName } from './icons'

export type ButtonVariant = 'next' | 'tonal' | 'text'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface Look {
  /** `next` is the red button: the one next step of a block. Everything else is `tonal` or `text`. */
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  icon?: IconName
  iconEnd?: IconName
}

function buttonClass({ variant = 'tonal', size = 'md', block = false }: Look, className?: string): string {
  return cx(styles.button, styles[variant], size !== 'md' && styles[size], block && styles.block, className)
}

function Content({ icon, iconEnd, children }: Pick<Look, 'icon' | 'iconEnd'> & { children: ReactNode }) {
  return (
    <>
      {icon && <Icon name={icon} size={18} />}
      {children}
      {iconEnd && <Icon name={iconEnd} size={16} />}
    </>
  )
}

type ButtonProps = Look & ComponentProps<'button'>

export function Button({ variant, size, block, icon, iconEnd, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, block }, className)} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>
        {children}
      </Content>
    </button>
  )
}

type ButtonLinkProps = Look & LinkProps

/** A link that looks like a button, for steps that go somewhere. */
export function ButtonLink({ variant, size, block, icon, iconEnd, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, block }, className)} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>
        {children}
      </Content>
    </Link>
  )
}

interface IconLook {
  icon: IconName
  /** What it does, for people who cannot see the icon. */
  label: string
  iconSize?: number
}

/** A round tonal button with only an icon: previous, next, close. */
export function IconButton({ icon, label, iconSize = 18, className, type = 'button', ...rest }: IconLook & ComponentProps<'button'>) {
  return (
    <button type={type} aria-label={label} className={cx(styles.round, className)} {...rest}>
      <Icon name={icon} size={iconSize} />
    </button>
  )
}

/** The same for a step that goes somewhere. */
export function IconLink({ icon, label, iconSize = 18, className, ...rest }: IconLook & LinkProps) {
  return (
    <Link aria-label={label} className={cx(styles.round, className)} {...rest}>
      <Icon name={icon} size={iconSize} />
    </Link>
  )
}
