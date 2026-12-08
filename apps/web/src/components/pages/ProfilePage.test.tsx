import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { ApiError } from '../../services/http.ts'
import * as posts from '../../services/postsService.ts'
import type { PostSummary } from '../../services/postsService.ts'
import * as users from '../../services/usersService.ts'
import type { UserProfile } from '../../services/usersService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { ProfilePage } from './ProfilePage.tsx'

vi.mock('../../services/postsService.ts')
vi.mock('../../services/usersService.ts')

const me = { id: 'me', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const signedIn = () => makeAuth({ status: 'authenticated', user: me })

const profile = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  id: 'u2',
  name: 'julio',
  bio: 'Dev front-end',
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
  postCount: 3,
  followerCount: 25,
  followedByMe: false,
  ...overrides,
})

const post = (id: string, title: string): PostSummary => ({
  id,
  title,
  description: 'Descrição',
  thumbnailUrl: null,
  tags: [],
  author: { id: 'u2', name: 'julio', avatarUrl: null },
  likeCount: 0,
  commentCount: 0,
  shareCount: 0,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
})

const page = (data: PostSummary[], totalPages = 1) => ({ data, meta: { page: 1, limit: 12, total: data.length, totalPages } })

function renderProfile(route: string, auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/perfil" element={<ProfilePage />} />
      <Route path="/perfil/:id" element={<ProfilePage />} />
    </Routes>,
    { route, auth },
  )
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(users.getUserProfile).mockResolvedValue(profile())
    vi.mocked(posts.listPosts).mockResolvedValue(page([post('p1', 'Botões 3D')]))
  })

  it("shows another user's profile with the follow button and their projects", async () => {
    renderProfile('/perfil/u2', signedIn())

    expect(await screen.findByRole('heading', { level: 1, name: 'julio' })).toBeInTheDocument()
    expect(users.getUserProfile).toHaveBeenCalledWith('u2', expect.anything())
    expect(screen.getByText('Dev front-end')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Editar perfil' })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Projetos' })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByRole('heading', { name: 'Botões 3D' })).toBeInTheDocument()
    expect(posts.listPosts).toHaveBeenCalledWith({ author: 'u2', has: undefined, page: 1 }, expect.anything())
  })

  it('shows the own profile without "Seguir", with "Editar perfil" and "Meus projetos"', async () => {
    vi.mocked(users.getUserProfile).mockResolvedValue(profile({ id: 'me', name: 'Ana' }))
    renderProfile('/perfil', signedIn())

    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
    expect(users.getUserProfile).toHaveBeenCalledWith('me', expect.anything())
    expect(screen.queryByRole('button', { name: /Segui/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar perfil' })).toHaveAttribute('href', '/perfil/editar')
    expect(screen.getByRole('tab', { name: 'Meus projetos' })).toBeInTheDocument()
  })

  it('also treats /perfil/<my id> as the own profile', async () => {
    vi.mocked(users.getUserProfile).mockResolvedValue(profile({ id: 'me', name: 'Ana' }))
    renderProfile('/perfil/me', signedIn())

    expect(await screen.findByRole('link', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Seguir' })).not.toBeInTheDocument()
  })

  it('lets visitors see a profile and shows "Seguir" for them too', async () => {
    renderProfile('/perfil/u2')

    expect(await screen.findByRole('button', { name: 'Seguir' })).toBeInTheDocument()
  })

  it('filters the list by likes in "Aprovados" and by shares in "Compartilhados"', async () => {
    renderProfile('/perfil/u2')
    await screen.findByRole('heading', { level: 1, name: 'julio' })

    await userEvent.click(screen.getByRole('tab', { name: 'Aprovados' }))
    expect(await screen.findByRole('tab', { name: 'Aprovados' })).toHaveAttribute('aria-selected', 'true')
    expect(posts.listPosts).toHaveBeenLastCalledWith({ author: 'u2', has: 'likes', page: 1 }, expect.anything())

    await userEvent.click(screen.getByRole('tab', { name: 'Compartilhados' }))
    expect(posts.listPosts).toHaveBeenLastCalledWith({ author: 'u2', has: 'shares', page: 1 }, expect.anything())

    await userEvent.click(screen.getByRole('tab', { name: 'Projetos' }))
    expect(posts.listPosts).toHaveBeenLastCalledWith({ author: 'u2', has: undefined, page: 1 }, expect.anything())
  })

  it('restores the tab and the page from the URL', async () => {
    renderProfile('/perfil/u2?aba=compartilhados&page=2')

    expect(await screen.findByRole('tab', { name: 'Compartilhados' })).toHaveAttribute('aria-selected', 'true')
    expect(posts.listPosts).toHaveBeenCalledWith({ author: 'u2', has: 'shares', page: 2 }, expect.anything())
  })

  it('ignores an unknown tab in the URL', async () => {
    renderProfile('/perfil/u2?aba=qualquer')

    expect(await screen.findByRole('tab', { name: 'Projetos' })).toHaveAttribute('aria-selected', 'true')
  })

  it('paginates and goes back to the first page when the tab changes', async () => {
    const second = page([post('p1', 'Botões 3D')], 3)
    vi.mocked(posts.listPosts).mockResolvedValue({ ...second, meta: { ...second.meta, page: 2 } })
    renderProfile('/perfil/u2?page=2')
    await screen.findByRole('heading', { name: 'Botões 3D' })

    await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(posts.listPosts).toHaveBeenLastCalledWith({ author: 'u2', has: undefined, page: 3 }, expect.anything())

    await userEvent.click(screen.getByRole('tab', { name: 'Aprovados' }))
    expect(posts.listPosts).toHaveBeenLastCalledWith({ author: 'u2', has: 'likes', page: 1 }, expect.anything())
  })

  it('shows the empty state of a tab', async () => {
    vi.mocked(posts.listPosts).mockResolvedValue(page([]))
    renderProfile('/perfil/u2?aba=aprovados')

    expect(await screen.findByText('Nenhum post encontrado.')).toBeInTheDocument()
  })

  it('updates the connections counter right away when following and unfollowing', async () => {
    vi.mocked(users.followUser).mockResolvedValue(undefined)
    vi.mocked(users.unfollowUser).mockResolvedValue(undefined)
    renderProfile('/perfil/u2', signedIn())

    await userEvent.click(await screen.findByRole('button', { name: 'Seguir' }))
    expect(await screen.findByText('Conexões', { exact: false })).toHaveTextContent('26 Conexões')
    expect(screen.getByRole('button', { name: 'Seguindo' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Seguindo' }))
    expect(await screen.findByText('Conexões', { exact: false })).toHaveTextContent('25 Conexões')
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
  })

  it('shows "Seguindo" when the viewer already follows the user', async () => {
    vi.mocked(users.getUserProfile).mockResolvedValue(profile({ followedByMe: true }))
    renderProfile('/perfil/u2', signedIn())

    expect(await screen.findByRole('button', { name: 'Seguindo' })).toBeInTheDocument()
  })

  it('says when the user does not exist', async () => {
    vi.mocked(users.getUserProfile).mockRejectedValue(new ApiError({ status: 404, title: 'Not Found' }))
    renderProfile('/perfil/nope')

    expect(await screen.findByRole('status')).toHaveTextContent('Usuário não encontrado.')
  })

  it('shows an alert when the profile fails to load', async () => {
    vi.mocked(users.getUserProfile).mockRejectedValue(new ApiError({ status: 500, title: 'Internal Server Error' }))
    renderProfile('/perfil/u2')

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o perfil.')
  })

  it('shows a loading state first', () => {
    vi.mocked(users.getUserProfile).mockReturnValue(new Promise(() => {}))
    renderProfile('/perfil/u2')

    expect(screen.getByRole('status')).toHaveTextContent('Carregando perfil...')
  })
})
