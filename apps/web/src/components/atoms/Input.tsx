import type { InputHTMLAttributes } from 'react'

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded bg-field px-4 py-2 text-sm text-page placeholder:text-surface focus:outline-2 focus:outline-primary ${className}`}
      {...props}
    />
  )
}
