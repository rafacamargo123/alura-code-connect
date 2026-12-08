import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Comment } from '../../services/postsService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { CommentItem } from './CommentItem.tsx'

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }

const comment: Comment = {
  id: 'c1',
  body: 'Quanto tempo levou?',
  createdAt: '2026-01-01T00:00:00Z',
  author: { id: 'u2', name: 'gabriel_luz', avatarUrl: null },
  replies: [{ id: 'r1', body: 'Uns 3 dias!', createdAt: '2026-01-02T00:00:00Z', author: { id: 'u3', name: 'julio', avatarUrl: null } }],
}

describe('CommentItem', () => {
  it('shows the comment and toggles its replies', async () => {
    renderWithProviders(<CommentItem comment={comment} onRequireLogin={() => {}} onReply={vi.fn()} />)
    expect(screen.getByText('Quanto tempo levou?', { exact: false })).toBeInTheDocument()
    expect(screen.queryByText('Uns 3 dias!', { exact: false })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ver respostas' }))
    expect(screen.getByText('Uns 3 dias!', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar respostas' })).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar respostas' }))
    expect(screen.queryByText('Uns 3 dias!', { exact: false })).not.toBeInTheDocument()
  })

  it('has no replies toggle when there are no replies', () => {
    renderWithProviders(<CommentItem comment={{ ...comment, replies: [] }} onRequireLogin={() => {}} onReply={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /respostas/ })).not.toBeInTheDocument()
  })

  it('asks visitors to log in instead of opening the reply form', async () => {
    const onRequireLogin = vi.fn()
    renderWithProviders(<CommentItem comment={comment} onRequireLogin={onRequireLogin} onReply={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Responder' }))
    expect(onRequireLogin).toHaveBeenCalledOnce()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('lets signed-in users reply and then shows the replies', async () => {
    const onReply = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<CommentItem comment={comment} onRequireLogin={() => {}} onReply={onReply} />, {
      auth: makeAuth({ status: 'authenticated', user }),
    })

    await userEvent.click(screen.getByRole('button', { name: 'Responder' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Responder a @gabriel_luz' }), 'Valeu!')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(onReply).toHaveBeenCalledWith('c1', 'Valeu!')
    expect(await screen.findByRole('button', { name: 'Ocultar respostas' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('prefills the form with the handle when replying to a reply', async () => {
    renderWithProviders(<CommentItem comment={comment} onRequireLogin={() => {}} onReply={vi.fn()} />, {
      auth: makeAuth({ status: 'authenticated', user }),
    })
    await userEvent.click(screen.getByRole('button', { name: 'Ver respostas' }))
    await userEvent.click(screen.getAllByRole('button', { name: 'Responder' })[1]!)
    expect(screen.getByRole('textbox')).toHaveValue('@julio ')
  })
})
