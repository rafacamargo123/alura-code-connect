import { Link } from 'react-router'
import { Avatar } from '../atoms/Avatar.tsx'

type AuthorBadgeProps = {
  id: string
  name: string
  avatarUrl?: string | null
  className?: string
}

/** Avatar + @usuário do autor do post; leva ao perfil dele. O nome acessível é o texto visível. */
export function AuthorBadge({ id, name, avatarUrl, className = '' }: AuthorBadgeProps) {
  return (
    <Link
      to={`/perfil/${id}`}
      className={`inline-flex items-center gap-2 text-sm font-semibold text-mid-gray hover:text-text ${className}`}
    >
      <Avatar name={name} src={avatarUrl} />
      <span>@{name}</span>
    </Link>
  )
}
