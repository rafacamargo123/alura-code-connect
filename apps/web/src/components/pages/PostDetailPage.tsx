import { useEffect } from 'react'
import { useLocation, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { useFetch } from '../../hooks/useFetch.ts'
import { ApiError } from '../../services/http.ts'
import { getPost } from '../../services/postsService.ts'
import { CodeBlock } from '../molecules/CodeBlock.tsx'
import { CommentList } from '../organisms/CommentList.tsx'
import { PostCard } from '../organisms/PostCard.tsx'

/** Página de um post: card, código e comentários. Público (comentar e curtir exigem login). */
export function PostDetailPage() {
  const { id = '' } = useParams()
  const { status } = useAuth()
  const { hash } = useLocation()
  const anonymous = status === 'anonymous'
  const { data: post, error, setData } = useFetch((signal) => getPost(id, signal), [id, anonymous])

  // O router não rola até a âncora sozinho (o conteúdo só existe depois da requisição).
  useEffect(() => {
    if (post && hash === '#comentarios') document.getElementById('comentarios')?.scrollIntoView?.()
  }, [post, hash])

  if (error && !post) {
    const notFound = error instanceof ApiError && (error.status === 404 || error.status === 422)
    return (
      <p role={notFound ? 'status' : 'alert'} className="text-center text-lg text-text">
        {notFound ? 'Post não encontrado.' : 'Não foi possível carregar o post.'}
      </p>
    )
  }
  if (!post) {
    return (
      <p role="status" className="text-center text-lg text-muted">
        Carregando post...
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <PostCard post={post} variant="detail" />
        <CodeBlock code={post.code} />
      </div>
      <CommentList
        key={post.id}
        postId={post.id}
        onCommentAdded={() => setData((current) => current && { ...current, commentCount: current.commentCount + 1 })}
      />
    </div>
  )
}
