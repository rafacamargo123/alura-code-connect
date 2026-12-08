import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import type { Comment, Reply } from '../../services/postsService.ts'
import { Avatar } from '../atoms/Avatar.tsx'
import { CommentForm } from './CommentForm.tsx'

type CommentItemProps = {
  comment: Comment
  /** Visitantes não comentam: o pai decide o que fazer (levar ao login). */
  onRequireLogin: () => void
  /** Envia uma resposta a este comentário. */
  onReply: (parentId: string, body: string) => Promise<void>
}

function CommentLine({ comment, onReply }: { comment: Reply; onReply: () => void }) {
  const profilePath = `/perfil/${comment.author.id}`
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        {/* A foto repete o link do nome: fora da ordem de tabulação e da árvore de acessibilidade. */}
        <Link to={profilePath} tabIndex={-1} aria-hidden="true">
          <Avatar name={comment.author.name} src={comment.author.avatarUrl} />
        </Link>
        <p className="pt-1 text-sm text-surface">
          <Link to={profilePath} className="font-semibold hover:underline">
            @{comment.author.name}
          </Link>{' '}
          {comment.body}
        </p>
      </div>
      <button type="button" onClick={onReply} className="w-fit cursor-pointer text-sm font-semibold text-surface hover:underline">
        Responder
      </button>
    </div>
  )
}

/** Um comentário de primeiro nível, com as respostas recolhíveis e o formulário de resposta. */
export function CommentItem({ comment, onRequireLogin, onReply }: CommentItemProps) {
  const { status } = useAuth()
  const [showReplies, setShowReplies] = useState(false)
  const [replyTo, setReplyTo] = useState<string | null>(null) // texto inicial do formulário

  function openReply(initial: string) {
    if (status !== 'authenticated') return onRequireLogin()
    setReplyTo(initial)
  }

  async function submitReply(body: string) {
    await onReply(comment.id, body)
    setReplyTo(null)
    setShowReplies(true)
  }

  return (
    <article className="flex flex-col gap-2">
      <CommentLine comment={comment} onReply={() => openReply('')} />
      {comment.replies.length > 0 && (
        <button
          type="button"
          aria-expanded={showReplies}
          onClick={() => setShowReplies((open) => !open)}
          className="flex w-fit cursor-pointer items-center gap-2 text-xs text-surface"
        >
          <span aria-hidden="true" className="w-8 border-t border-surface" />
          {showReplies ? 'Ocultar respostas' : 'Ver respostas'}
        </button>
      )}
      {showReplies && comment.replies.length > 0 && (
        <ul aria-label={`Respostas a @${comment.author.name}`} className="flex flex-col gap-2 pl-10">
          {comment.replies.map((reply) => (
            <li key={reply.id}>
              <CommentLine comment={reply} onReply={() => openReply(`@${reply.author.name} `)} />
            </li>
          ))}
        </ul>
      )}
      {replyTo !== null && (
        <div className="pl-10">
          <CommentForm
            label={`Responder a @${comment.author.name}`}
            initialValue={replyTo}
            onSubmit={submitReply}
            onCancel={() => setReplyTo(null)}
            autoFocus
          />
        </div>
      )}
    </article>
  )
}
