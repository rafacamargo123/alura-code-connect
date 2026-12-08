import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.tsx'
import * as posts from './services/postsService.ts'
import * as users from './services/usersService.ts'
import { makeAuth, renderWithProviders } from './test/renderWithProviders.tsx'

vi.mock('./services/postsService.ts')
vi.mock('./services/usersService.ts')

const user = { id: '1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const emptyPage = { data: [], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } }

describe('App', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(posts.listPosts).mockResolvedValue(emptyPage)
    vi.mocked(posts.listTags).mockResolvedValue([])
  })

  it('lets anonymous users see the feed, with the Login link in the menu', async () => {
    renderWithProviders(<App />, { route: '/' })
    expect(await screen.findByText('Nenhum post encontrado.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Buscar posts' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('shows "Sair" in the menu for signed-in users', async () => {
    renderWithProviders(<App />, { route: '/', auth: makeAuth({ status: 'authenticated', user }) })
    expect(await screen.findByRole('button', { name: 'Sair' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
  })

  it('sends anonymous users who try to publish to the login page', async () => {
    renderWithProviders(<App />, { route: '/publicar' })
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders the publish page for signed-in users', async () => {
    renderWithProviders(<App />, { route: '/publicar', auth: makeAuth({ status: 'authenticated', user }) })
    expect(await screen.findByRole('heading', { name: 'Novo projeto' })).toBeInTheDocument()
  })

  it("shows another user's profile to anonymous visitors", async () => {
    vi.mocked(users.getUserProfile).mockResolvedValue({
      id: 'u2',
      name: 'julio',
      bio: null,
      avatarUrl: null,
      createdAt: '2026-01-01T00:00:00Z',
      postCount: 0,
      followerCount: 0,
      followedByMe: false,
    })
    renderWithProviders(<App />, { route: '/perfil/u2' })
    expect(await screen.findByRole('heading', { level: 1, name: 'julio' })).toBeInTheDocument()
  })

  it('sends anonymous users who open their own profile or the edit page to the login', async () => {
    const { unmount } = renderWithProviders(<App />, { route: '/perfil' })
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
    unmount()
    renderWithProviders(<App />, { route: '/perfil/editar' })
    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders the edit page for signed-in users', async () => {
    renderWithProviders(<App />, { route: '/perfil/editar', auth: makeAuth({ status: 'authenticated', user }) })
    expect(await screen.findByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
  })

  it('renders the login and signup pages', () => {
    const { unmount } = renderWithProviders(<App />, { route: '/login' })
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
    unmount()
    renderWithProviders(<App />, { route: '/cadastro' })
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login, back to where they came from', async () => {
    renderWithProviders(<App />, {
      route: '/login',
      auth: makeAuth({ status: 'authenticated', user }),
    })
    expect(await screen.findByText('Nenhum post encontrado.')).toBeInTheDocument()
  })

  it('keeps the visitor flow: publish -> login keeps the destination', async () => {
    renderWithProviders(<App />, { route: '/publicar' })
    await userEvent.click(await screen.findByRole('link', { name: 'Crie seu cadastro!' }))
    expect(await screen.findByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
  })

  it('shows a loading state while the session is restored on a protected page', () => {
    renderWithProviders(<App />, { route: '/publicar', auth: makeAuth({ status: 'loading' }) })
    expect(screen.getByRole('status')).toHaveTextContent('Carregando...')
  })
})
