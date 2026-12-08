import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as posts from '../../services/postsService.ts'
import type { PostSummary } from '../../services/postsService.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { FeedPage } from './FeedPage.tsx'

vi.mock('../../services/postsService.ts')

const post = (id: string, title: string, tags = [{ name: 'React', slug: 'react' }]): PostSummary => ({
  id,
  title,
  description: `desc ${title}`,
  thumbnailUrl: null,
  tags,
  author: { id: 'u', name: 'julio', avatarUrl: null },
  likeCount: 0,
  commentCount: 0,
  shareCount: 0,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
})
const page = (data: PostSummary[], totalPages = 1) => ({
  data,
  meta: { page: 1, limit: 12, total: data.length, totalPages },
})

describe('FeedPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(posts.listPosts).mockResolvedValue(page([post('1', 'Botões 3D'), post('2', 'Slider')]))
    vi.mocked(posts.listTags).mockResolvedValue([
      { name: 'React', slug: 'react' },
      { name: 'CSS', slug: 'css' },
    ])
  })

  it('lists the posts for visitors', async () => {
    renderWithProviders(<FeedPage />)
    expect(await screen.findByRole('heading', { name: 'Botões 3D' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Slider' })).toBeInTheDocument()
    expect(posts.listPosts).toHaveBeenCalledWith(
      { q: undefined, tags: [], sort: 'recent', page: 1 },
      expect.any(AbortSignal),
    )
  })

  it('searches on the backend after the user stops typing', async () => {
    renderWithProviders(<FeedPage />)
    await screen.findByRole('heading', { name: 'Botões 3D' })

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar posts' }), 'slider')

    await waitFor(() =>
      expect(posts.listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'slider' }), expect.any(AbortSignal)),
    )
  })

  it('filters by tag and clears everything', async () => {
    renderWithProviders(<FeedPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Filtrar por CSS' }))

    await waitFor(() =>
      expect(posts.listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ tags: ['css'] }), expect.any(AbortSignal)),
    )
    expect(screen.getByRole('button', { name: 'Remover filtro CSS' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }))
    await waitFor(() =>
      expect(posts.listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ tags: [] }), expect.any(AbortSignal)),
    )
    expect(screen.queryByRole('button', { name: 'Limpar tudo' })).not.toBeInTheDocument()
  })

  it('switches to the popular tab', async () => {
    renderWithProviders(<FeedPage />)
    await screen.findByRole('heading', { name: 'Botões 3D' })

    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))

    await waitFor(() =>
      expect(posts.listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'popular' }), expect.any(AbortSignal)),
    )
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
  })

  it('paginates', async () => {
    vi.mocked(posts.listPosts).mockResolvedValue(page([post('1', 'Botões 3D')], 2))
    renderWithProviders(<FeedPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Próxima' }))

    await waitFor(() =>
      expect(posts.listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.any(AbortSignal)),
    )
  })

  it('shows an error with retry when the API fails', async () => {
    vi.mocked(posts.listPosts).mockRejectedValueOnce(new Error('boom'))
    renderWithProviders(<FeedPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByRole('heading', { name: 'Botões 3D' })).toBeInTheDocument()
  })
})
