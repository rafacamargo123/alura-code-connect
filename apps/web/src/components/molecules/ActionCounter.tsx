import { Link } from 'react-router'
import { Icon, type IconName } from '../atoms/Icon.tsx'

type ActionCounterProps = {
  icon: IconName
  count: number
  /** Nome da ação (ex.: "Curtir"), só para leitores de tela: o nome acessível fica "Curtir 12". */
  label: string
  /** Link em vez de botão (ex.: ir para os comentários). */
  to?: string
  onClick?: () => void
  /** Estado de alternância (curtir): vira `aria-pressed` e destaca o ícone. */
  pressed?: boolean
  disabled?: boolean
}

/** Ícone com contador embaixo, como as ações do card (curtir, compartilhar, comentar). */
export function ActionCounter({ icon, count, label, to, onClick, pressed, disabled }: ActionCounterProps) {
  const classes = `flex flex-col items-center ${pressed ? 'text-primary' : 'text-mid-gray'} hover:text-text disabled:cursor-not-allowed disabled:opacity-60`
  const content = (
    <>
      <Icon name={icon} />
      {/* Sem aria-label: o nome vem do conteúdo, então inclui o texto visível (WCAG 2.5.3). */}
      <span className="sr-only">{label}</span>{' '}
      <span className="text-sm">{count}</span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`cursor-pointer ${classes}`}
    >
      {content}
    </button>
  )
}
