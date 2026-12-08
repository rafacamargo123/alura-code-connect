import { useState } from 'react'
import { Icon } from './Icon.tsx'

type PostThumbnailProps = {
  /** URL da imagem; `null` quando o post não tem thumbnail. */
  src: string | null
  alt?: string
  /** `feed`: card compacto; `detail`: versão alta da página do post. */
  size?: 'feed' | 'detail'
  /** `top`: só os cantos de cima (o card continua embaixo); `all`: moldura isolada. */
  rounded?: 'top' | 'all'
  className?: string
}

const sizes = { feed: 'h-60 p-6', detail: 'h-80 px-4 py-6' }

/**
 * Moldura cinza com a imagem do post. Sem imagem (ou se ela falhar ao carregar) mostra um
 * placeholder, para o layout do card não quebrar.
 */
export function PostThumbnail({ src, alt = '', size = 'feed', rounded = 'top', className = '' }: PostThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = src !== null && failedSrc !== src

  return (
    <div className={`${rounded === 'top' ? 'rounded-t-lg' : 'rounded-lg'} bg-field ${sizes[size]} ${className}`}>
      <div className="size-full overflow-hidden rounded-lg shadow-editor">
        {showImage ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailedSrc(src)}
            className="size-full object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label="Post sem imagem"
            className="flex size-full flex-col items-center justify-center gap-2 bg-surface text-mid-gray"
          >
            <Icon name="code" className="size-12" />
            <span className="text-lg">Sem imagem</span>
          </div>
        )}
      </div>
    </div>
  )
}
