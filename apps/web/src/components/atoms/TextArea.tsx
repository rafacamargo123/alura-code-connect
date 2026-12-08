import type { TextareaHTMLAttributes } from 'react'

export function TextArea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full resize-y rounded bg-field px-4 py-2 text-sm text-page placeholder:text-surface focus:outline-2 focus:outline-primary ${className}`}
      {...props}
    />
  )
}
