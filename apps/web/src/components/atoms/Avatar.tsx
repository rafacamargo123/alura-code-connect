import type { HTMLAttributes } from 'react'

type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name: string
  /** Foto do usuário; sem ela, mostra a inicial do nome. */
  src?: string | null
  /** `sm`: ao lado de nomes (posts e comentários); `xl`: cabeçalho do perfil. */
  size?: 'sm' | 'xl'
}

const sizes = {
  sm: 'size-8 text-sm',
  xl: 'size-40 text-5xl md:size-64 md:text-6xl',
}

/** Avatar do usuário: foto ou inicial. Decorativo: o nome vem ao lado. */
export function Avatar({ name, src, size = 'sm', className = '', ...props }: AvatarProps) {
  const initial = name.replace(/^@/, '').trim().charAt(0).toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-light-gray font-semibold text-surface ${sizes[size]} ${className}`}
      {...props}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initial}
    </span>
  )
}
