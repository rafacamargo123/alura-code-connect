import type { InputHTMLAttributes } from 'react'

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
}

export function Checkbox({ label, id, className = '', ...props }: CheckboxProps) {
  return (
    <label htmlFor={id} className={`flex cursor-pointer items-center gap-2 text-sm text-field ${className}`}>
      <span className="relative inline-flex size-7 shrink-0">
        <input
          id={id}
          type="checkbox"
          className="peer size-7 cursor-pointer appearance-none rounded border-2 border-field bg-transparent checked:border-primary focus-visible:outline-2 focus-visible:outline-primary"
          {...props}
        />
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute inset-0 hidden size-7 p-1.5 text-primary peer-checked:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12l5 5L20 7" />
        </svg>
      </span>
      {label}
    </label>
  )
}
