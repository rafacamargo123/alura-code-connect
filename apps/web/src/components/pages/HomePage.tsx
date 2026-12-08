import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { Button } from '../atoms/Button.tsx'
import { Heading } from '../atoms/Heading.tsx'
import { Text } from '../atoms/Text.tsx'

export function HomePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    void navigate('/login', { replace: true })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4">
      <section className="flex w-full max-w-md flex-col gap-6 rounded-4xl border border-black bg-surface p-8">
        <Heading>Olá, {user?.name}</Heading>
        <Text className="text-muted">{user?.email}</Text>
        <Button type="button" onClick={handleLogout}>
          Sair
        </Button>
      </section>
    </main>
  )
}
