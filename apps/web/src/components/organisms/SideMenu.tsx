import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { Logo } from '../atoms/Logo.tsx'
import { NavItem } from '../molecules/NavItem.tsx'

/**
 * Menu lateral (barra inferior no mobile). O último item depende da sessão: "Login" para
 * visitantes e "Sair" para quem está autenticado.
 */
export function SideMenu() {
  const { status, user, logout } = useAuth()
  const { pathname } = useLocation()
  const onFeed = pathname === '/' || pathname.startsWith('/posts/')
  // Perfil ativo no próprio perfil (com ou sem id) e na edição; o perfil dos outros não conta.
  const onProfile =
    pathname === '/perfil' || pathname === '/perfil/editar' || (user !== null && pathname === `/perfil/${user.id}`)

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-around gap-2 bg-surface px-2 py-2 md:sticky md:inset-auto md:top-14 md:w-44 md:flex-col md:justify-start md:gap-20 md:self-start md:rounded-lg md:px-4 md:py-10"
    >
      <Link to="/" className="hidden md:block">
        <Logo />
      </Link>
      <div className="flex items-center justify-around gap-2 md:w-full md:flex-col md:gap-10">
        <Link
          to="/publicar"
          className="w-full rounded-lg border border-primary px-4 py-3 text-center text-sm text-primary hover:brightness-110 md:text-2xl"
        >
          Publicar
        </Link>
        <NavItem icon="feed" to="/" active={onFeed}>
          Feed
        </NavItem>
        <NavItem icon="account" to="/perfil" active={onProfile}>
          Perfil
        </NavItem>
        <NavItem icon="info" to="/sobre-nos" active={pathname === '/sobre-nos'}>
          Sobre nós
        </NavItem>
        {status === 'authenticated' && (
          <NavItem icon="logout" onClick={logout}>
            Sair
          </NavItem>
        )}
        {status === 'anonymous' && (
          <NavItem icon="login" to="/login">
            Login
          </NavItem>
        )}
        {/* Reserva o espaço enquanto a sessão é restaurada, para o menu não "pular". */}
        {status === 'loading' && <div aria-hidden="true" className="h-20 w-24 md:h-28" />}
      </div>
    </nav>
  )
}
