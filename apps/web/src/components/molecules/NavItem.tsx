import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from '../atoms/Icon.tsx'

type NavItemProps = {
  icon: IconName
  children: ReactNode
  /** Navega para a rota. */
  to?: string
  /** Sem `to`, vira um botão. */
  onClick?: () => void
  active?: boolean
  disabled?: boolean
}

const base = 'flex flex-col items-center justify-center gap-2 px-2 py-2 text-center text-xs md:text-2xl'

/** Item do menu lateral: ícone sobre o rótulo. Link, botão ou desabilitado (ainda sem página). */
export function NavItem({ icon, children, to, onClick, active = false, disabled = false }: NavItemProps) {
  const content = (
    <>
      <Icon name={icon} className="size-6 md:size-8" />
      <span>{children}</span>
    </>
  )
  const color = active ? 'text-text' : 'text-mid-gray'

  if (disabled) {
    return (
      <button type="button" disabled className={`${base} ${color} cursor-not-allowed opacity-60`}>
        {content}
      </button>
    )
  }
  if (to) {
    return (
      <Link to={to} aria-current={active ? 'page' : undefined} className={`${base} ${color} hover:text-text`}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className={`${base} ${color} cursor-pointer hover:text-text`}>
      {content}
    </button>
  )
}
