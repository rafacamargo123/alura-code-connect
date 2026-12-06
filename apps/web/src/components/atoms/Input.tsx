import type { InputHTMLAttributes } from 'react'

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg bg-field px-4 py-2.5 text-sm text-page placeholder:text-page/60 focus:outline-2 focus:outline-primary ${className}`}
      {...props}
    />
  )
}
