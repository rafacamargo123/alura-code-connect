import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PostSummary } from '../../services/postsService.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { PostGrid } from './PostGrid.tsx'

vi.mock('../../services/postsService.ts')

const make = (id: string, title: string): PostSummary => ({
  id,
  title,
  description: 'desc',
  thumbnailUrl: null,
  tags: [],
  author: { id: 'u', name: 'ana', avatarUrl: null },
  likeCount: 0,
  commentCount: 0,
  shareCount: 0,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
})

describe('PostGrid', () => {
  it('renders one card per post', () => {
    renderWithProviders(
      <PostGrid posts={[make('1', 'Primeiro'), make('2', 'Segundo')]} loading={false} error={false} onRetry={() => {}} />,
    )
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Segundo' })).toBeInTheDocument()
  })

  it('announces loading, empty and error states', async () => {
    const onRetry = vi.fn()
    const { rerender } = renderWithProviders(<PostGrid posts={undefined} loading error={false} onRetry={onRetry} />)
    expect(screen.getByRole('status')).toHaveTextContent('Carregando posts...')

    rerender(<PostGrid posts={[]} loading={false} error={false} onRetry={onRetry} />)
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum post encontrado.')

    rerender(<PostGrid posts={undefined} loading={false} error onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os posts.')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
