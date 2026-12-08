import { useState, type SubmitEvent } from 'react'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon.tsx'
import { Button } from '../atoms/Button.tsx'
import { Checkbox } from '../atoms/Checkbox.tsx'
import { FormField } from '../molecules/FormField.tsx'
import { FormHeader } from '../molecules/FormHeader.tsx'

export type SignupValues = {
  name: string
  email: string
  password: string
  remember: boolean
}

type SignupFormProps = {
  onSubmit?: (values: SignupValues) => void
}

export function SignupForm({ onSubmit }: SignupFormProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit?.({ name, email, password, remember })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <FormHeader title="Cadastro" subtitle="Olá! Preencha seus dados." />
      <div className="flex flex-col gap-4">
        <FormField
          id="name"
          label="Nome"
          placeholder="Nome completo"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
        <FormField
          id="password"
          label="Senha"
          type="password"
          placeholder="******"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Checkbox
          id="remember"
          label="Lembrar-me"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
      </div>
      <Button type="submit" icon={<ArrowRightIcon />}>
        Cadastrar
      </Button>
    </form>
  )
}
