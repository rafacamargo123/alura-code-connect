import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '../../services/authService.ts'
import { ApiError } from '../../services/http.ts'
import * as users from '../../services/usersService.ts'
import { ProfileForm } from './ProfileForm.tsx'

vi.mock('../../services/usersService.ts')

const user: User = { id: 'u1', name: 'julio', email: 'j@x.com', bio: 'Dev', avatarUrl: null, createdAt: '2026-01-01T00:00:00Z' }

describe('ProfileForm', () => {
  beforeEach(() => vi.resetAllMocks())

  it('starts with the current bio', () => {
    render(<ProfileForm user={user} onUpdated={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveValue('Dev')
    expect(screen.getByText('3 de 500 caracteres')).toBeInTheDocument()
  })

  it('saves the bio, reports the updated user and closes', async () => {
    const saved = { ...user, bio: 'Nova bio' }
    vi.mocked(users.updateMyProfile).mockResolvedValue(saved)
    const onUpdated = vi.fn()
    const onClose = vi.fn()
    render(<ProfileForm user={user} onUpdated={onUpdated} onClose={onClose} />)

    await userEvent.clear(screen.getByRole('textbox', { name: 'Bio' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Bio' }), '  Nova bio ')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(users.updateMyProfile).toHaveBeenCalledWith({ bio: 'Nova bio' })
    expect(onUpdated).toHaveBeenCalledWith(saved)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('sends an empty bio as null', async () => {
    vi.mocked(users.updateMyProfile).mockResolvedValue({ ...user, bio: null })
    render(<ProfileForm user={user} onUpdated={vi.fn()} onClose={vi.fn()} />)

    await userEvent.clear(screen.getByRole('textbox', { name: 'Bio' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(users.updateMyProfile).toHaveBeenCalledWith({ bio: null })
  })

  it('shows an error and stays open when saving fails', async () => {
    vi.mocked(users.updateMyProfile).mockRejectedValue(new ApiError({ status: 422, title: 'Unprocessable' }))
    const onClose = vi.fn()
    render(<ProfileForm user={user} onUpdated={vi.fn()} onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('no máximo 500 caracteres')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes without saving on cancel', async () => {
    const onClose = vi.fn()
    render(<ProfileForm user={user} onUpdated={vi.fn()} onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(users.updateMyProfile).not.toHaveBeenCalled()
  })

  it('uploads the chosen photo right away', async () => {
    const withPhoto = { ...user, avatarUrl: 'http://files/avatars/a.webp' }
    vi.mocked(users.uploadAvatar).mockResolvedValue(withPhoto)
    const onUpdated = vi.fn()
    render(<ProfileForm user={user} onUpdated={onUpdated} onClose={vi.fn()} />)
    const file = new File(['x'], 'a.png', { type: 'image/png' })

    await userEvent.upload(screen.getByLabelText('Selecionar foto do perfil'), file)

    expect(users.uploadAvatar).toHaveBeenCalledWith(file)
    expect(onUpdated).toHaveBeenCalledWith(withPhoto)
  })

  it('explains an invalid photo', async () => {
    vi.mocked(users.uploadAvatar).mockRejectedValue(new ApiError({ status: 422, title: 'Unprocessable' }))
    render(<ProfileForm user={user} onUpdated={vi.fn()} onClose={vi.fn()} />)

    await userEvent.upload(screen.getByLabelText('Selecionar foto do perfil'), new File(['x'], 'a.png', { type: 'image/png' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('PNG, JPEG ou WebP')
  })

  it('offers to remove the photo only when there is one', async () => {
    vi.mocked(users.removeAvatar).mockResolvedValue(undefined)
    const onUpdated = vi.fn()
    const { rerender } = render(<ProfileForm user={user} onUpdated={onUpdated} onClose={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Remover foto' })).not.toBeInTheDocument()

    const withPhoto = { ...user, avatarUrl: 'http://files/avatars/a.webp' }
    rerender(<ProfileForm user={withPhoto} onUpdated={onUpdated} onClose={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }))

    expect(users.removeAvatar).toHaveBeenCalledOnce()
    expect(onUpdated).toHaveBeenCalledWith({ ...withPhoto, avatarUrl: null })
  })
})
