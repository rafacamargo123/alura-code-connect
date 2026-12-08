import { Navigate, Outlet } from 'react-router'
import { useAuth } from './AuthContext.ts'

/** Só deixa passar usuários autenticados; os demais vão para /login. */
export function RequireAuth() {
  const { status } = useAuth()
  if (status === 'loading') return <p role="status" className="p-8 text-muted">Carregando...</p>
  if (status === 'anonymous') return <Navigate to="/login" replace />
  return <Outlet />
}

/** Telas de login/cadastro: usuários já autenticados vão para a home. */
export function RedirectIfAuthenticated() {
  const { status } = useAuth()
  if (status === 'loading') return <p role="status" className="p-8 text-muted">Carregando...</p>
  if (status === 'authenticated') return <Navigate to="/" replace />
  return <Outlet />
}
