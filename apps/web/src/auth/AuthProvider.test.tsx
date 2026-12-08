import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as authService from '../services/authService.ts'
import * as http from '../services/http.ts'
import { tokenStorage } from '../services/tokenStorage.ts'
import { useAuth } from './AuthContext.ts'
import { AuthProvider } from './AuthProvider.tsx'

vi.mock('../services/authService.ts')
vi.mock('../services/http.ts', () => ({ revokeSession: vi.fn(), setUnauthorizedHandler: vi.fn() }))

const user = { id: '1', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }

function Probe() {
  const { status, user: current, login, register, logout } = useAuth()
  return (
    <div>
      <p data-testid="status">{status}</p>
      <p data-testid="name">{current?.name ?? '-'}</p>
      <button onClick={() => void login({ email: 'ana@example.com', password: 'secret123', remember: false })}>
        login
      </button>
      <button
        onClick={() =>
          void register({ name: 'Ana', email: 'ana@example.com', password: 'secret123', remember: true })
        }
      >
        register
      </button>
      <button onClick={logout}>logout</button>
    </div>
  )
}

function renderProvider() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.resetAllMocks()
  })

  it('starts anonymous without a stored token', () => {
    renderProvider()
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(authService.getCurrentUser).not.toHaveBeenCalled()
  })

  it('restores the session from a stored token', async () => {
    tokenStorage.set({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 }, true)
    vi.mocked(authService.getCurrentUser).mockResolvedValue(user)
    renderProvider()
    expect(screen.getByTestId('status')).toHaveTextContent('loading')
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(screen.getByTestId('name')).toHaveTextContent('Ana')
  })

  it('drops an invalid stored token', async () => {
    tokenStorage.set({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 }, true)
    vi.mocked(authService.getCurrentUser).mockRejectedValue(new Error('401'))
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    expect(tokenStorage.get()).toBeNull()
  })

  it('logs in, stores the token and loads the user', async () => {
    vi.mocked(authService.login).mockResolvedValue({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 })
    vi.mocked(authService.getCurrentUser).mockResolvedValue(user)
    renderProvider()
    await userEvent.click(screen.getByRole('button', { name: 'login' }))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(authService.login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret123' })
    expect(tokenStorage.get()).toBe('jwt')
    expect(sessionStorage.length).toBe(1)
  })

  it('registers and then logs in with the same credentials', async () => {
    vi.mocked(authService.register).mockResolvedValue(user)
    vi.mocked(authService.login).mockResolvedValue({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 })
    vi.mocked(authService.getCurrentUser).mockResolvedValue(user)
    renderProvider()
    await userEvent.click(screen.getByRole('button', { name: 'register' }))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(authService.register).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'secret123',
    })
    expect(localStorage.length).toBe(1)
  })

  it('logs out and clears the token', async () => {
    tokenStorage.set({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 }, true)
    vi.mocked(authService.getCurrentUser).mockResolvedValue(user)
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    await userEvent.click(screen.getByRole('button', { name: 'logout' }))
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(tokenStorage.get()).toBeNull()
  })

  it('revokes the refresh token on the server when logging out', async () => {
    tokenStorage.set({ accessToken: 'jwt', refreshToken: 'refresh', expiresIn: 900 }, true)
    vi.mocked(authService.getCurrentUser).mockResolvedValue(user)
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    await userEvent.click(screen.getByRole('button', { name: 'logout' }))
    expect(http.revokeSession).toHaveBeenCalledWith('refresh')
  })

  it('does not call the server on logout when there is no session', async () => {
    renderProvider()
    await userEvent.click(screen.getByRole('button', { name: 'logout' }))
    expect(http.revokeSession).not.toHaveBeenCalled()
  })
})
