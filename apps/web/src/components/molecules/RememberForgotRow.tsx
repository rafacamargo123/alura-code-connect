import type { InputHTMLAttributes } from 'react'
import { Checkbox } from '../atoms/Checkbox.tsx'
import { Link } from '../atoms/Link.tsx'

type RememberForgotRowProps = {
  checkboxProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>
  forgotHref?: string
}

export function RememberForgotRow({ checkboxProps, forgotHref = '#' }: RememberForgotRowProps) {
  return (
    <div className="flex items-center justify-between">
      <Checkbox id="remember" label="Lembrar-me" {...checkboxProps} />
      <Link href={forgotHref}>Esqueci a senha</Link>
    </div>
  )
}
