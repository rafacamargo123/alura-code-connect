import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import * as posts from '../../services/postsService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { PostActions } from './PostActions.tsx'

vi.mock('../../services/postsService.ts')

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const post = { id: 'p1', title: 'Botões', likeCount: 2, likedByMe: false, shareCount: 1, commentCount: 5 }

function renderActions(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<PostActions post={post} />} />
      <Route path="/login" element={<p>login route</p>} />
    </Routes>,
    { auth },
  )
}

const signedIn = () => makeAuth({ status: 'authenticated', user })

describe('PostActions', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(posts.likePost).mockResolvedValue()
    vi.mocked(posts.unlikePost).mockResolvedValue()
    vi.mocked(posts.sharePost).mockResolvedValue()
  })

  it('shows the counters with accessible names and a link to the comments', () => {
    renderActions()
    expect(screen.getByRole('button', { name: 'Curtir 2' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Compartilhar 1' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Comentários 5' })).toHaveAttribute('href', '/posts/p1#comentarios')
  })

  it('sends visitors to the login page instead of liking', async () => {
    renderActions()
    await userEvent.click(screen.getByRole('button', { name: 'Curtir 2' }))
    expect(await screen.findByText('login route')).toBeInTheDocument()
    expect(posts.likePost).not.toHaveBeenCalled()
  })

  it('likes and unlikes optimistically for signed-in users', async () => {
    renderActions(signedIn())

    await userEvent.click(screen.getByRole('button', { name: 'Curtir 2' }))
    expect(screen.getByRole('button', { name: 'Curtir 3' })).toHaveAttribute('aria-pressed', 'true')
    expect(posts.likePost).toHaveBeenCalledWith('p1')

    await userEvent.click(screen.getByRole('button', { name: 'Curtir 3' }))
    expect(screen.getByRole('button', { name: 'Curtir 2' })).toHaveAttribute('aria-pressed', 'false')
    expect(posts.unlikePost).toHaveBeenCalledWith('p1')
  })

  it('rolls the like back when the request fails', async () => {
    vi.mocked(posts.likePost).mockRejectedValue(new Error('boom'))
    renderActions(signedIn())

    await userEvent.click(screen.getByRole('button', { name: 'Curtir 2' }))

    expect(await screen.findByRole('button', { name: 'Curtir 2' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('Não foi possível curtir')
  })

  it('copies the link and counts the share when the native share sheet is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
    renderActions()

    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar 1' }))

    await waitFor(() => expect(posts.sharePost).toHaveBeenCalledWith('p1'))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/posts/p1`)
    expect(screen.getByRole('status')).toHaveTextContent('Link copiado')
    expect(screen.getByRole('button', { name: 'Compartilhar 2' })).toBeInTheDocument()
  })

  it('uses the native share sheet when available, and does not count a cancelled share', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'))
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    renderActions()

    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar 1' }))

    expect(share).toHaveBeenCalledWith({ title: 'Botões', url: `${window.location.origin}/posts/p1` })
    expect(posts.sharePost).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Compartilhar 1' })).toBeInTheDocument()
  })
})
