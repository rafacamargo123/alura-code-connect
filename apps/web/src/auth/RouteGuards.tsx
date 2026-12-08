import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext.ts'
import { getRedirectTarget } from './redirect.ts'

/** Só deixa passar usuários autenticados; os demais vão para /login. */
export function RequireAuth() {
  const { status } = useAuth()
  const { pathname, search } = useLocation()
  if (status === 'loading') return <p role="status" className="p-8 text-muted">Carregando...</p>
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: `${pathname}${search}` }} />
  return <Outlet />
}

/** Telas de login/cadastro: usuários já autenticados voltam para onde estavam (ou o feed). */
export function RedirectIfAuthenticated() {
  const { status } = useAuth()
  const { state } = useLocation()
  if (status === 'loading') return <p role="status" className="p-8 text-muted">Carregando...</p>
  if (status === 'authenticated') return <Navigate to={getRedirectTarget(state)} replace />
  return <Outlet />
}
