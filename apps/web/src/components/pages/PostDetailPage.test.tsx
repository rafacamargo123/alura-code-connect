import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { ApiError } from '../../services/http.ts'
import * as posts from '../../services/postsService.ts'
import type { PostDetail } from '../../services/postsService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { PostDetailPage } from './PostDetailPage.tsx'

vi.mock('../../services/postsService.ts')

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const detail: PostDetail = {
  id: 'p1',
  title: 'Titulo do post',
  description: 'Descrição completa',
  thumbnailUrl: null,
  tags: [{ name: 'React', slug: 'react' }],
  author: { id: 'u', name: 'julio', avatarUrl: null },
  likeCount: 12,
  commentCount: 1,
  shareCount: 4,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
  code: 'const a = 1',
}

function renderPage(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/posts/:id" element={<PostDetailPage />} />
    </Routes>,
    { route: '/posts/p1', auth },
  )
}

describe('PostDetailPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(posts.getPost).mockResolvedValue(detail)
    vi.mocked(posts.listComments).mockResolvedValue({
      data: [
        {
          id: 'c1',
          body: 'Achei muito bom!',
          createdAt: '2026-01-01T00:00:00Z',
          author: { id: 'u2', name: 'marcia', avatarUrl: null },
          replies: [],
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
  })

  it('shows the post, its code and the comments to visitors, who cannot comment', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'Titulo do post' })).toBeInTheDocument()
    expect(screen.getByText('Descrição completa')).toBeInTheDocument()
    expect(screen.getByText('const a = 1')).toBeInTheDocument()
    expect(await screen.findByText('Achei muito bom!', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Faça login' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('lets signed-in users comment, and updates the comment counter', async () => {
    vi.mocked(posts.createComment).mockResolvedValue({
      id: 'c2',
      body: 'Meu comentário',
      createdAt: '2026-01-02T00:00:00Z',
      author: { id: 'u1', name: 'Ana', avatarUrl: null },
      replies: [],
    })
    renderPage(makeAuth({ status: 'authenticated', user }))
    const field = await screen.findByRole('textbox', { name: 'Escreva um comentário' })
    expect(screen.getByRole('link', { name: 'Comentários 1' })).toBeInTheDocument()

    const { default: userEvent } = await import('@testing-library/user-event')
    await userEvent.type(field, 'Meu comentário')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByRole('link', { name: 'Comentários 2' })).toBeInTheDocument()
  })

  it('shows a not-found message', async () => {
    vi.mocked(posts.getPost).mockRejectedValue(new ApiError({ status: 404, title: 'Not Found' }))
    renderPage()
    expect(await screen.findByText('Post não encontrado.')).toBeInTheDocument()
  })

  it('shows an error for other failures', async () => {
    vi.mocked(posts.getPost).mockRejectedValue(new ApiError({ status: 500, title: 'Server' }))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o post.')
  })
})
