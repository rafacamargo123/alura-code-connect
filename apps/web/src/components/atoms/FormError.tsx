import type { HTMLAttributes } from 'react'

export function FormError({ className = '', ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p role="alert" className={`text-sm text-danger ${className}`} {...props} />
}
