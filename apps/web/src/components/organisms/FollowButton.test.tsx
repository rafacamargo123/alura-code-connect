import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router'
import { ApiError } from '../../services/http.ts'
import * as users from '../../services/usersService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { FollowButton } from './FollowButton.tsx'

vi.mock('../../services/usersService.ts')

const user = { id: 'me', name: 'Ana', email: 'ana@example.com', bio: null, avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }
const signedIn = () => makeAuth({ status: 'authenticated', user })

function LoginProbe() {
  const { state } = useLocation() as { state: { from?: string } | null }
  return <p>login, volta para {state?.from}</p>
}

describe('FollowButton', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(users.followUser).mockResolvedValue(undefined)
    vi.mocked(users.unfollowUser).mockResolvedValue(undefined)
  })

  it('shows "Seguir" or "Seguindo" according to the state', () => {
    const { unmount } = renderWithProviders(<FollowButton userId="u2" following={false} onChange={vi.fn()} />, { auth: signedIn() })
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
    unmount()
    renderWithProviders(<FollowButton userId="u2" following onChange={vi.fn()} />, { auth: signedIn() })
    expect(screen.getByRole('button', { name: 'Seguindo' })).toBeInTheDocument()
  })

  it('follows optimistically and calls the API', async () => {
    const onChange = vi.fn()
    renderWithProviders(<FollowButton userId="u2" following={false} onChange={onChange} />, { auth: signedIn() })

    await userEvent.click(screen.getByRole('button', { name: 'Seguir' }))

    expect(onChange).toHaveBeenCalledWith(true)
    expect(users.followUser).toHaveBeenCalledWith('u2')
  })

  it('unfollows when already following', async () => {
    const onChange = vi.fn()
    renderWithProviders(<FollowButton userId="u2" following onChange={onChange} />, { auth: signedIn() })

    await userEvent.click(screen.getByRole('button', { name: 'Seguindo' }))

    expect(onChange).toHaveBeenCalledWith(false)
    expect(users.unfollowUser).toHaveBeenCalledWith('u2')
  })

  it('rolls back and shows an error when the API fails', async () => {
    vi.mocked(users.followUser).mockRejectedValue(new ApiError({ status: 500, title: 'Internal Server Error' }))
    const onChange = vi.fn()
    renderWithProviders(<FollowButton userId="u2" following={false} onChange={onChange} />, { auth: signedIn() })

    await userEvent.click(screen.getByRole('button', { name: 'Seguir' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível seguir')
    expect(onChange).toHaveBeenNthCalledWith(1, true)
    expect(onChange).toHaveBeenNthCalledWith(2, false)
  })

  it('sends visitors to the login, remembering where to come back', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/perfil/:id" element={<FollowButton userId="u2" following={false} onChange={vi.fn()} />} />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>,
      { route: '/perfil/u2?aba=aprovados' },
    )

    await userEvent.click(screen.getByRole('button', { name: 'Seguir' }))

    expect(await screen.findByText('login, volta para /perfil/u2?aba=aprovados')).toBeInTheDocument()
    expect(users.followUser).not.toHaveBeenCalled()
  })
})
