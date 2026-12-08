import { useState, type FormEvent } from 'react'
import { Button } from '../atoms/Button.tsx'

type CommentFormProps = {
  /** Nome acessível do campo (ex.: "Escreva um comentário"). */
  label: string
  onSubmit: (body: string) => Promise<void>
  onCancel?: () => void
  initialValue?: string
  autoFocus?: boolean
}

/** Campo + botões para escrever um comentário ou resposta. Fica sobre o painel cinza dos comentários. */
export function CommentForm({ label, onSubmit, onCancel, initialValue = '', autoFocus }: CommentFormProps) {
  const [body, setBody] = useState(initialValue)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = body.trim()
    if (!trimmed) return
    setSubmitting(true)
    setError(false)
    try {
      await onSubmit(trimmed)
      setBody('')
    } catch {
      setError(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-2">
      <textarea
        aria-label={label}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={2}
        maxLength={2000}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- abre sob demanda, depois do clique em "Responder".
        autoFocus={autoFocus}
        className="w-full resize-y rounded bg-surface px-4 py-2 text-sm text-text placeholder:text-mid-gray focus:outline-2 focus:outline-primary"
      />
      {error && (
        <p role="alert" className="text-sm text-surface">
          Não foi possível enviar. Tente novamente.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" fullWidth={false} disabled={submitting || !body.trim()}>
          Enviar
        </Button>
        {onCancel && (
          <Button type="button" variant="dark" size="sm" fullWidth={false} onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}
