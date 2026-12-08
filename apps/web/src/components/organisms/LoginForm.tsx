import { useState, type SubmitEvent } from 'react'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon.tsx'
import { Button } from '../atoms/Button.tsx'
import { FormField } from '../molecules/FormField.tsx'
import { FormHeader } from '../molecules/FormHeader.tsx'
import { RememberForgotRow } from '../molecules/RememberForgotRow.tsx'

export type LoginValues = {
  identifier: string
  password: string
  remember: boolean
}

type LoginFormProps = {
  onSubmit?: (values: LoginValues) => void
}

export function LoginForm({ onSubmit }: LoginFormProps) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit?.({ identifier, password, remember })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <div className="flex flex-col gap-10">
        <FormHeader title="Login" subtitle="Boas-vindas! Faça seu login." />
        <div className="flex flex-col gap-4">
          <FormField
            id="identifier"
            label="Email ou usuário"
            placeholder="usuario123"
            autoComplete="username"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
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
      <Button type="submit" icon={<ArrowRightIcon />}>
        Login
      </Button>
    </form>
  )
}
