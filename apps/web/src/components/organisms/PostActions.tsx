import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { likePost, sharePost, unlikePost, type PostSummary } from '../../services/postsService.ts'
import { ActionCounter } from '../molecules/ActionCounter.tsx'

type PostActionsProps = {
  post: Pick<PostSummary, 'id' | 'title' | 'likeCount' | 'likedByMe' | 'shareCount' | 'commentCount'>
}

/**
 * Curtir, compartilhar e comentar. Visitantes podem compartilhar, mas curtir leva ao login
 * (e volta para esta página depois).
 */
export function PostActions({ post }: PostActionsProps) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [liked, setLiked] = useState(post.likedByMe)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [shareCount, setShareCount] = useState(post.shareCount)
  const [notice, setNotice] = useState('')

  // Ressincroniza quando o post é recarregado (ex.: depois de sair da conta), sem efeito.
  const [synced, setSynced] = useState({ liked: post.likedByMe, count: post.likeCount })
  if (synced.liked !== post.likedByMe || synced.count !== post.likeCount) {
    setSynced({ liked: post.likedByMe, count: post.likeCount })
    setLiked(post.likedByMe)
    setLikeCount(post.likeCount)
  }

  async function toggleLike() {
    if (status !== 'authenticated') {
      await navigate('/login', { state: { from: `${pathname}${search}` } })
      return
    }
    const next = !liked
    setLiked(next)
    setLikeCount((count) => count + (next ? 1 : -1))
    try {
      await (next ? likePost(post.id) : unlikePost(post.id))
    } catch {
      setLiked(!next)
      setLikeCount((count) => count + (next ? -1 : 1))
      setNotice('Não foi possível curtir. Tente novamente.')
    }
  }

  async function share() {
    const url = `${window.location.origin}/posts/${post.id}`
    setNotice('')
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: post.title, url })
      } else {
        await navigator.clipboard.writeText(url)
        setNotice('Link copiado')
      }
    } catch (error) {
      // O usuário fechou a folha de compartilhamento: não conta.
      if (error instanceof DOMException && error.name === 'AbortError') return
      setNotice('Não foi possível compartilhar.')
      return
    }
    setShareCount((count) => count + 1)
    // O contador é "extra": uma falha aqui não deve atrapalhar o compartilhamento já feito.
    await sharePost(post.id).catch(() => setShareCount((count) => count - 1))
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-4">
        <ActionCounter icon="code" label="Curtir" count={likeCount} pressed={liked} onClick={() => void toggleLike()} />
        <ActionCounter icon="share" label="Compartilhar" count={shareCount} onClick={() => void share()} />
        <ActionCounter icon="chat" label="Comentários" count={post.commentCount} to={`/posts/${post.id}#comentarios`} />
      </div>
      <p role="status" className="min-h-4 text-xs text-primary">
        {notice}
      </p>
    </div>
  )
}
