import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon, type IconName } from './Icon.tsx'

type TagProps = {
  /** `default`: cinza claro; `active`: filtro selecionado. */
  variant?: 'default' | 'active'
  /** Ícone ao final (ex.: `close` para remover). */
  icon?: IconName
  /** Quando presente, a tag vira um botão. */
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  'aria-label'?: string
  'aria-pressed'?: boolean
  className?: string
  children: ReactNode
}

const variants = { default: 'bg-light-gray', active: 'bg-field' }

export function Tag({ variant = 'default', icon, onClick, className = '', children, ...aria }: TagProps) {
  const classes = `inline-flex items-center gap-2 rounded px-2 py-1 text-lg text-surface ${variants[variant]} ${className}`
  const content = (
    <>
      {children}
      {icon && <Icon name={icon} className="size-4" />}
    </>
  )
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`cursor-pointer hover:brightness-110 ${classes}`} {...aria}>
        {content}
      </button>
    )
  }
  return (
    <span className={classes} {...aria}>
      {content}
    </span>
  )
}
