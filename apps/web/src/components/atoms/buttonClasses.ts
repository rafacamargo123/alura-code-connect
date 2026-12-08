export type ButtonVariant = 'primary' | 'outline' | 'neutral' | 'dark'
export type ButtonSize = 'md' | 'sm' | 'compact'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-petrol',
  outline: 'border border-primary text-primary',
  neutral: 'border border-mid-gray text-mid-gray',
  dark: 'border border-surface text-surface',
}

const sizes: Record<ButtonSize, string> = {
  md: 'px-6 py-3',
  sm: 'px-4 py-1 text-sm',
  compact: 'px-4 py-3 text-lg',
}

type ButtonClassesOptions = { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean }

/** Classes visuais do `Button`, também usadas por links que precisam parecer botões. */
export function buttonClasses({ variant = 'primary', size = 'md', fullWidth = true }: ButtonClassesOptions = {}): string {
  return `flex ${fullWidth ? 'w-full' : 'w-auto'} cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${variants[variant]}`
}
