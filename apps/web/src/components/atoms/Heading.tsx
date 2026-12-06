import type { HTMLAttributes } from 'react'

export function Heading({ className = '', ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h1 className={`text-3xl font-semibold text-text ${className}`} {...props} />
}
