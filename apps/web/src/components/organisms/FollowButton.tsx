import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { followUser, unfollowUser } from '../../services/usersService.ts'
import { Button } from '../atoms/Button.tsx'
import { FormError } from '../atoms/FormError.tsx'

type FollowButtonProps = {
  userId: string
  following: boolean
  /** Chamado já na ação (otimista) e de novo, com o valor anterior, se a API falhar. */
  onChange: (following: boolean) => void
}

/** Seguir / Seguindo. Visitantes vão ao login e voltam para este perfil depois. */
export function FollowButton({ userId, following, onChange }: FollowButtonProps) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    if (status !== 'authenticated') {
      await navigate('/login', { state: { from: `${pathname}${search}` } })
      return
    }
    const next = !following
    setPending(true)
    setError('')
    onChange(next)
    try {
      await (next ? followUser(userId) : unfollowUser(userId))
    } catch {
      onChange(!next)
      setError(next ? 'Não foi possível seguir. Tente novamente.' : 'Não foi possível deixar de seguir. Tente novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Button variant="neutral" size="compact" fullWidth={false} disabled={pending} onClick={() => void toggle()}>
        {following ? 'Seguindo' : 'Seguir'}
      </Button>
      {error && <FormError>{error}</FormError>}
    </div>
  )
}
