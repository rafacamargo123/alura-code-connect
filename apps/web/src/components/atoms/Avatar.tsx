import type { HTMLAttributes } from 'react'

type AvatarProps = HTMLAttributes<HTMLSpanElement> & { name: string }

/** Avatar de iniciais (a API ainda não guarda foto de perfil). Decorativo: o nome vem ao lado. */
export function Avatar({ name, className = '', ...props }: AvatarProps) {
  const initial = name.replace(/^@/, '').trim().charAt(0).toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-light-gray text-sm font-semibold text-surface ${className}`}
      {...props}
    >
      {initial}
    </span>
  )
}
