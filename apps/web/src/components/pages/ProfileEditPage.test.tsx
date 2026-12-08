import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import * as users from '../../services/usersService.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { ProfileEditPage } from './ProfileEditPage.tsx'

vi.mock('../../services/usersService.ts')

const me = { id: 'me', name: 'Ana', email: 'ana@example.com', bio: 'Oi', avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }

describe('ProfileEditPage', () => {
  beforeEach(() => vi.resetAllMocks())

  it('edits the signed-in user, refreshes the session user and goes back to the profile', async () => {
    const saved = { ...me, bio: 'Nova bio' }
    vi.mocked(users.updateMyProfile).mockResolvedValue(saved)
    const auth = makeAuth({ status: 'authenticated', user: me })
    renderWithProviders(
      <Routes>
        <Route path="/perfil/editar" element={<ProfileEditPage />} />
        <Route path="/perfil" element={<p>perfil</p>} />
      </Routes>,
      { route: '/perfil/editar', auth },
    )

    expect(screen.getByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
    await userEvent.clear(screen.getByRole('textbox', { name: 'Bio' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Bio' }), 'Nova bio')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(auth.updateUser).toHaveBeenCalledWith(saved)
    expect(await screen.findByText('perfil')).toBeInTheDocument()
  })

  it('goes back to the profile on cancel', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/perfil/editar" element={<ProfileEditPage />} />
        <Route path="/perfil" element={<p>perfil</p>} />
      </Routes>,
      { route: '/perfil/editar', auth: makeAuth({ status: 'authenticated', user: me }) },
    )

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByText('perfil')).toBeInTheDocument()
  })
})
