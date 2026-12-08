import { Avatar } from '../atoms/Avatar.tsx'

/** Avatar + @usuário do autor do post ou do comentário. */
export function AuthorBadge({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-semibold text-mid-gray ${className}`}>
      <Avatar name={name} />
      <span>@{name}</span>
    </span>
  )
}
