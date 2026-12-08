import type { HTMLAttributes } from 'react'

// Cada parte do logo é posicionada por uma moldura (inset) e a imagem a preenche, como no Figma.
const parts = [
  { src: '/logo-part-1.svg', inset: 'inset-[35.48%_88.04%_6.09%_0]' },
  { src: '/logo-part-2.svg', inset: 'inset-[15.11%_78.6%_26.47%_9.43%]' },
  { src: '/logo-part-3.svg', inset: 'inset-[0_0_0_26.88%]' },
]

export function Logo({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="img"
      aria-label="Code Connect"
      className={`relative h-10 w-32 overflow-clip ${className}`}
      {...props}
    >
      {parts.map(({ src, inset }) => (
        <div key={src} className={`absolute ${inset}`}>
          <img src={src} alt="" className="absolute inset-0 block size-full max-w-none" />
        </div>
      ))}
    </div>
  )
}
