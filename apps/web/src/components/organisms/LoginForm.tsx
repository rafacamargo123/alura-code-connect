import { useState, type SubmitEvent } from 'react'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon.tsx'
import { Button } from '../atoms/Button.tsx'
import { Heading } from '../atoms/Heading.tsx'
import { Text } from '../atoms/Text.tsx'
import { FormField } from '../molecules/FormField.tsx'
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-8">
        <Heading>Login</Heading>
        <Text className="text-2xl">Boas-vindas! Faça seu login.</Text>
      </div>
      <FormField
        id="identifier"
        label="Email ou usuário"
        placeholder="usuario123"
        autoComplete="username"
        required
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
      />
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
      <Button type="submit" icon={<ArrowRightIcon />}>
        Login
      </Button>
    </form>
  )
}
