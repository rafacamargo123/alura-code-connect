import type { AnchorHTMLAttributes, ReactNode } from 'react'

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: 'underline' | 'primary'
  icon?: ReactNode
}

const variants = {
  underline: 'text-sm text-text underline hover:text-primary',
  primary: 'inline-flex items-center gap-2 text-lg font-medium text-primary hover:brightness-110',
}

export function Link({ variant = 'underline', icon, children, className = '', ...props }: LinkProps) {
  return (
    <a className={`${variants[variant]} ${className}`} {...props}>
      {children}
      {icon}
    </a>
  )
}
