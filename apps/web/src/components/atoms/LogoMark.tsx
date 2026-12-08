import type { HTMLAttributes } from 'react'

// Só o ícone (elos) do logo. Cada parte é posicionada por uma moldura (inset) e a imagem a preenche, como no Figma.
const parts = [
  { src: '/logo-mark-part-1.svg', inset: 'inset-[25.85%_44.08%_-0.01%_0]' },
  { src: '/logo-mark-part-2.svg', inset: 'inset-[0_0_25.85%_44.08%]' },
]

/** Ícone do Code Connect, decorativo (o texto ao lado é quem comunica). */
export function LogoMark({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div aria-hidden="true" className={`relative h-22 w-19 shrink-0 overflow-clip ${className}`} {...props}>
      {parts.map(({ src, inset }) => (
        <div key={src} className={`absolute ${inset}`}>
          <img src={src} alt="" className="absolute inset-0 block size-full max-w-none" />
        </div>
      ))}
    </div>
  )
}
