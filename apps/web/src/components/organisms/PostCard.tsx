import { Link } from 'react-router'
import type { PostSummary } from '../../services/postsService.ts'
import { PostThumbnail } from '../atoms/PostThumbnail.tsx'
import { Tag } from '../atoms/Tag.tsx'
import { AuthorBadge } from '../molecules/AuthorBadge.tsx'
import { PostActions } from './PostActions.tsx'

type PostCardProps = {
  post: PostSummary
  /** `feed`: card compacto com link para o post; `detail`: versão larga da página do post. */
  variant?: 'feed' | 'detail'
  /** No feed, clicar numa tag adiciona o filtro; sem isso, a tag leva ao feed filtrado. */
  onTagClick?: (slug: string) => void
}

/** Card de publicação, compartilhado pelo feed e pela página de detalhes. */
export function PostCard({ post, variant = 'feed', onTagClick }: PostCardProps) {
  const detail = variant === 'detail'
  const Title = detail ? 'h1' : 'h2'
  const href = `/posts/${post.id}`

  return (
    <article className="flex h-full flex-col">
      {detail ? (
        <PostThumbnail src={post.thumbnailUrl} alt={post.title} size="detail" />
      ) : (
        <Link to={href} tabIndex={-1} aria-hidden="true">
          <PostThumbnail src={post.thumbnailUrl} />
        </Link>
      )}
      <div className="flex flex-1 flex-col gap-4 rounded-b-lg bg-surface p-4">
        <div className="flex flex-col gap-2 text-light-gray">
          <Title className={`font-semibold ${detail ? 'text-2xl' : 'text-lg'}`}>
            {detail ? post.title : <Link to={href}>{post.title}</Link>}
          </Title>
          <p className={`text-sm ${detail ? '' : 'line-clamp-3'}`}>{post.description}</p>
        </div>
        {post.tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-2.5">
            {post.tags.map((tag) => (
              <li key={tag.slug}>
                {onTagClick ? (
                  <Tag onClick={() => onTagClick(tag.slug)} aria-label={`Filtrar por ${tag.name}`}>
                    {tag.name}
                  </Tag>
                ) : (
                  <Link to={`/?tags=${tag.slug}`} aria-label={`Ver posts com a tag ${tag.name}`}>
                    <Tag>{tag.name}</Tag>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-end justify-between gap-4">
          <PostActions post={post} />
          <AuthorBadge id={post.author.id} name={post.author.name} avatarUrl={post.author.avatarUrl} />
        </div>
      </div>
    </article>
  )
}
