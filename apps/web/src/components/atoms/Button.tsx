import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode
  /** `primary`: preenchido; `outline`: contorno verde; `neutral`: contorno cinza; `dark`: contorno escuro (sobre o painel cinza). */
  variant?: 'primary' | 'outline' | 'neutral' | 'dark'
  /** `compact`: botão de ação ao lado de títulos (ex.: Seguir no perfil). */
  size?: 'md' | 'sm' | 'compact'
  /** Ocupa toda a largura do contêiner (padrão). */
  fullWidth?: boolean
}

const variants = {
  primary: 'bg-primary text-petrol',
  outline: 'border border-primary text-primary',
  neutral: 'border border-mid-gray text-mid-gray',
  dark: 'border border-surface text-surface',
}

const sizes = {
  md: 'px-6 py-3',
  sm: 'px-4 py-1 text-sm',
  compact: 'px-4 py-3 text-lg',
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
    <button
      className={`flex ${fullWidth ? 'w-full' : 'w-auto'} cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
      {icon}
    </button>
  )
}
