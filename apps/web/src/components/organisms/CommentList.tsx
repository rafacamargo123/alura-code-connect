import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { useFetch } from '../../hooks/useFetch.ts'
import {
  createComment,
  listComments,
  type Comment,
  type PageMeta,
} from '../../services/postsService.ts'
import { Button } from '../atoms/Button.tsx'
import { CommentForm } from './CommentForm.tsx'
import { CommentItem } from './CommentItem.tsx'

type CommentListProps = {
  postId: string
  /** Avisa a página para atualizar o contador de comentários do card. */
  onCommentAdded?: () => void
}

/** Painel "Comentários": lista (com respostas), paginação e formulário. Só quem está logado comenta. */
export function CommentList({ postId, onCommentAdded }: CommentListProps) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<Comment[]>([])
  const [meta, setMeta] = useState<PageMeta>()
  const { data, error, loading, reload } = useFetch((signal) => listComments(postId, page, signal), [postId, page])

  // Acumula as páginas conforme chegam (derivado durante o render, sem efeito).
  const [seen, setSeen] = useState<typeof data>()
  if (data && data !== seen) {
    setSeen(data)
    setMeta(data.meta)
    const known = new Set(items.map((c) => c.id))
    setItems(data.meta.page === 1 ? data.data : [...items, ...data.data.filter((c) => !known.has(c.id))])
  }

  const goToLogin = () => void navigate('/login', { state: { from: `${pathname}${search}#comentarios` } })

  async function addComment(body: string) {
    const created = await createComment(postId, { body })
    setItems((current) => [...current, created])
    onCommentAdded?.()
  }

  async function addReply(parentId: string, body: string) {
    const created = await createComment(postId, { body, parentId })
    const { replies: _none, ...reply } = created
    setItems((current) => current.map((c) => (c.id === parentId ? { ...c, replies: [...c.replies, reply] } : c)))
    onCommentAdded?.()
  }

  return (
    <section id="comentarios" aria-labelledby="comentarios-titulo" className="flex flex-col gap-6 bg-field px-4 py-8">
      <h2 id="comentarios-titulo" className="text-2xl font-semibold text-surface">
        Comentários
      </h2>

      {status === 'authenticated' ? (
        <CommentForm label="Escreva um comentário" onSubmit={addComment} />
      ) : (
        status === 'anonymous' && (
          <p className="text-sm text-surface">
            <button type="button" onClick={goToLogin} className="cursor-pointer font-semibold underline">
              Faça login
            </button>{' '}
            para comentar.
          </p>
        )
      )}

      {error && items.length === 0 ? (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm text-surface">
          <p>Não foi possível carregar os comentários.</p>
          <Button size="sm" fullWidth={false} onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      ) : loading && items.length === 0 ? (
        <p role="status" className="text-sm text-surface">
          Carregando comentários...
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-surface">Ainda não há comentários.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((comment) => (
            <li key={comment.id} className="border-b border-surface pb-4 last:border-b-0 last:pb-0">
              <CommentItem comment={comment} onRequireLogin={goToLogin} onReply={addReply} />
            </li>
          ))}
        </ul>
      )}

      {meta && page < meta.totalPages && (
        <Button size="sm" fullWidth={false} variant="dark" disabled={loading} onClick={() => setPage((p) => p + 1)}>
          Ver mais comentários
        </Button>
      )}
    </section>
  )
}
