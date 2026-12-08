import { useState, type SubmitEvent } from 'react'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon.tsx'
import { Button } from '../atoms/Button.tsx'
import { FormError } from '../atoms/FormError.tsx'
import { FormField } from '../molecules/FormField.tsx'
import { FormHeader } from '../molecules/FormHeader.tsx'
import { RememberForgotRow } from '../molecules/RememberForgotRow.tsx'

export type LoginValues = {
  email: string
  password: string
  remember: boolean
}

type LoginFormProps = {
  onSubmit?: (values: LoginValues) => void | Promise<void>
  submitting?: boolean
  error?: string
}

export function LoginForm({ onSubmit, submitting = false, error }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void onSubmit?.({ email, password, remember })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <div className="flex flex-col gap-10">
        <FormHeader title="Login" subtitle="Boas-vindas! Faça seu login." />
        <div className="flex flex-col gap-4">
          <FormField
            id="email"
            label="Email"
            type="email"
            placeholder="Digite seu email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="flex flex-col gap-2">
            <FormField
              id="password"
              label="Senha"
              type="password"
              placeholder="******"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <RememberForgotRow
              checkboxProps={{ checked: remember, onChange: (e) => setRemember(e.target.checked) }}
            />
          </div>
        </div>
      </div>
      {error && <FormError>{error}</FormError>}
      <Button type="submit" disabled={submitting} icon={<ArrowRightIcon />}>
        {submitting ? 'Entrando...' : 'Login'}
      </Button>
    </form>
  )
}
