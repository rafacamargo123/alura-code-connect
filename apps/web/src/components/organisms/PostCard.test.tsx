import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PostSummary } from '../../services/postsService.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { PostCard } from './PostCard.tsx'

vi.mock('../../services/postsService.ts')

const post: PostSummary = {
  id: 'p1',
  title: 'Botões 3D',
  description: 'Um conjunto de botões',
  thumbnailUrl: 'http://files/a.png',
  tags: [
    { name: 'React', slug: 'react' },
    { name: 'CSS', slug: 'css' },
  ],
  author: { id: 'u1', name: 'julio', avatarUrl: null },
  likeCount: 3,
  commentCount: 2,
  shareCount: 1,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
}

describe('PostCard', () => {
  it('renders the feed variant with a link to the post, tags, actions and author', () => {
    renderWithProviders(<PostCard post={post} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Botões 3D' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Botões 3D' })).toHaveAttribute('href', '/posts/p1')
    expect(screen.getByText('Um conjunto de botões')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver posts com a tag React' })).toHaveAttribute('href', '/?tags=react')
    expect(screen.getByRole('button', { name: 'Curtir 3' })).toBeInTheDocument()
    expect(screen.getByText('@julio')).toBeInTheDocument()
  })

  it('renders the detail variant as the page heading, without a link on the title', () => {
    renderWithProviders(<PostCard post={post} variant="detail" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Botões 3D' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Botões 3D' })).not.toBeInTheDocument()
    expect(screen.getByAltText('Botões 3D')).toHaveAttribute('src', 'http://files/a.png')
  })

  it('shows the placeholder when the post has no thumbnail', () => {
    // No feed a miniatura é decorativa (o título é o link), então fica fora da árvore de acessibilidade.
    const { unmount } = renderWithProviders(<PostCard post={{ ...post, thumbnailUrl: null }} />)
    expect(screen.getByRole('img', { name: 'Post sem imagem', hidden: true })).toBeInTheDocument()
    unmount()

    renderWithProviders(<PostCard post={{ ...post, thumbnailUrl: null }} variant="detail" />)
    expect(screen.getByRole('img', { name: 'Post sem imagem' })).toBeInTheDocument()
  })

  it('lets the feed add a tag as a filter', async () => {
    const onTagClick = vi.fn()
    renderWithProviders(<PostCard post={post} onTagClick={onTagClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar por CSS' }))
    expect(onTagClick).toHaveBeenCalledWith('css')
  })
})
