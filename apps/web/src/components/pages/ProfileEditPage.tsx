import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { ProfileForm } from '../organisms/ProfileForm.tsx'

/** Edição do próprio perfil: foto e bio (rota protegida por `RequireAuth`). */
export function ProfileEditPage() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  if (!user) return null
  return (
    <section className="rounded-lg bg-surface p-4 md:p-8">
      <ProfileForm user={user} onUpdated={updateUser} onClose={() => void navigate('/perfil')} />
    </section>
  )
}
