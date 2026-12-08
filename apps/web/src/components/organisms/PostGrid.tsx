import type { PostSummary } from '../../services/postsService.ts'
import { Button } from '../atoms/Button.tsx'
import { PostCard } from './PostCard.tsx'

type PostGridProps = {
  posts: PostSummary[] | undefined
  loading: boolean
  error: boolean
  onRetry: () => void
  onTagClick?: (slug: string) => void
}

/** Grade de cards do feed, com os estados de carregamento, erro e vazio. */
export function PostGrid({ posts, loading, error, onRetry, onTagClick }: PostGridProps) {
  if (error && !posts) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 text-center text-lg text-text">
        <p>Não foi possível carregar os posts.</p>
        <Button fullWidth={false} onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    )
  }
  if (!posts) {
    return (
      <p role="status" className="text-center text-lg text-muted">
        Carregando posts...
      </p>
    )
  }
  if (posts.length === 0) {
    return (
      <p role="status" className="text-center text-lg text-muted">
        Nenhum post encontrado.
      </p>
    )
  }
  return (
    <ul aria-busy={loading} className={`grid grid-cols-1 gap-6 md:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} onTagClick={onTagClick} />
        </li>
      ))}
    </ul>
  )
}
