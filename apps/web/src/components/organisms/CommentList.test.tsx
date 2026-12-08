import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import * as posts from '../../services/postsService.ts'
import type { Comment, Page } from '../../services/postsService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { CommentList } from './CommentList.tsx'

vi.mock('../../services/postsService.ts')

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const comment = (id: string, body: string, replies: Comment['replies'] = []): Comment => ({
  id,
  body,
  createdAt: '2026-01-01T00:00:00Z',
  author: { id: 'u2', name: 'marcia', avatarUrl: null },
  replies,
})
const page = (data: Comment[], p = 1, totalPages = 1): Page<Comment> => ({
  data,
  meta: { page: p, limit: 20, total: data.length, totalPages },
})

function renderList(auth = makeAuth(), onCommentAdded = vi.fn()) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<CommentList postId="p1" onCommentAdded={onCommentAdded} />} />
      <Route path="/login" element={<p>login route</p>} />
    </Routes>,
    { auth },
  )
}

describe('CommentList', () => {
  beforeEach(() => vi.resetAllMocks())

  it('lists the comments under a heading', async () => {
    vi.mocked(posts.listComments).mockResolvedValue(page([comment('c1', 'Muito bom!'), comment('c2', 'Show!')]))
    renderList()
    expect(await screen.findByText('Muito bom!', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Show!', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Comentários' })).toBeInTheDocument()
    expect(posts.listComments).toHaveBeenCalledWith('p1', 1, expect.any(AbortSignal))
  })

  it('shows an empty state', async () => {
    vi.mocked(posts.listComments).mockResolvedValue(page([]))
    renderList()
    expect(await screen.findByText('Ainda não há comentários.')).toBeInTheDocument()
  })

  it('does not let visitors comment: shows a login prompt', async () => {
    vi.mocked(posts.listComments).mockResolvedValue(page([]))
    renderList()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: 'Faça login' }))
    expect(await screen.findByText('login route')).toBeInTheDocument()
  })

  it('lets signed-in users add a comment', async () => {
    vi.mocked(posts.listComments).mockResolvedValue(page([]))
    vi.mocked(posts.createComment).mockResolvedValue(comment('c9', 'Novo comentário'))
    const onCommentAdded = vi.fn()
    renderList(makeAuth({ status: 'authenticated', user }), onCommentAdded)

    await userEvent.type(await screen.findByRole('textbox', { name: 'Escreva um comentário' }), 'Novo comentário')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(posts.createComment).toHaveBeenCalledWith('p1', { body: 'Novo comentário' })
    expect(await screen.findByText('Novo comentário', { exact: false })).toBeInTheDocument()
    expect(onCommentAdded).toHaveBeenCalledOnce()
  })

  it('adds a reply under its parent', async () => {
    vi.mocked(posts.listComments).mockResolvedValue(page([comment('c1', 'Pergunta')]))
    vi.mocked(posts.createComment).mockResolvedValue({ ...comment('r1', 'Resposta'), replies: [] })
    renderList(makeAuth({ status: 'authenticated', user }))

    await userEvent.click(await screen.findByRole('button', { name: 'Responder' }))
    const replyForm = screen.getByRole('textbox', { name: 'Responder a @marcia' }).closest('form')!
    await userEvent.type(within(replyForm).getByRole('textbox'), 'Resposta')
    await userEvent.click(within(replyForm).getByRole('button', { name: 'Enviar' }))

    expect(posts.createComment).toHaveBeenCalledWith('p1', { body: 'Resposta', parentId: 'c1' })
    expect(await screen.findByText('Resposta', { selector: 'p', exact: false })).toBeInTheDocument()
  })

  it('loads more pages on demand', async () => {
    vi.mocked(posts.listComments)
      .mockResolvedValueOnce(page([comment('c1', 'Primeiro')], 1, 2))
      .mockResolvedValueOnce(page([comment('c2', 'Segundo')], 2, 2))
    renderList()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais comentários' }))

    expect(await screen.findByText('Segundo', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Primeiro', { exact: false })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Ver mais comentários' })).not.toBeInTheDocument())
  })

  it('shows an error with a retry', async () => {
    vi.mocked(posts.listComments).mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(page([comment('c1', 'Voltou')]))
    renderList()
    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Voltou', { exact: false })).toBeInTheDocument()
  })
})
