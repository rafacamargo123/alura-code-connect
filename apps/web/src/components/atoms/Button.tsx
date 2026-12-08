import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonClasses.ts'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode
  /** `primary`: preenchido; `outline`: contorno verde; `neutral`: contorno cinza; `dark`: contorno escuro (sobre o painel cinza). */
  variant?: ButtonVariant
  /** `compact`: botão de ação ao lado de títulos (ex.: Seguir no perfil). */
  size?: ButtonSize
  /** Ocupa toda a largura do contêiner (padrão). */
  fullWidth?: boolean
}

export function Button({
  icon,
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button className={`${buttonClasses({ variant, size, fullWidth })} ${className}`} {...props}>
      {children}
      {icon}
    </button>
  )
}
