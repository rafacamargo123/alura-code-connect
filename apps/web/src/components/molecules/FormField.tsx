import type { InputHTMLAttributes } from 'react'
import { Input } from '../atoms/Input.tsx'
import { Label } from '../atoms/Label.tsx'

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
}

export function FormField({ id, label, ...inputProps }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...inputProps} />
    </div>
  )
}
