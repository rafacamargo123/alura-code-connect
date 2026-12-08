import { screen } from '@testing-library/react'
import type { UserProfile } from '../../services/usersService.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { ProfileHeader } from './ProfileHeader.tsx'

const profile: UserProfile = {
  id: 'u1',
  name: 'julio',
  bio: 'Dev front-end',
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
  postCount: 3,
  followerCount: 25,
  followedByMe: false,
}

describe('ProfileHeader', () => {
  it('shows the handle, the name as the page heading, the bio and the counters', () => {
    renderWithProviders(<ProfileHeader profile={profile} />)

    expect(screen.getByText('@julio')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'julio' })).toBeInTheDocument()
    expect(screen.getByText('Dev front-end')).toBeInTheDocument()
    expect(screen.getByText('Projetos', { exact: false })).toHaveTextContent('3 Projetos')
    expect(screen.getByText('Conexões', { exact: false })).toHaveTextContent('25 Conexões')
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('omits the bio paragraph when there is none', () => {
    renderWithProviders(<ProfileHeader profile={{ ...profile, bio: null }} />)
    expect(screen.queryByText('Dev front-end')).not.toBeInTheDocument()
  })

  it('shows the photo and the given action', () => {
    const { container } = renderWithProviders(
      <ProfileHeader profile={{ ...profile, avatarUrl: 'http://files/a.webp' }} action={<button type="button">Seguir</button>} />,
    )
    expect(container.querySelector('img')).toHaveAttribute('src', 'http://files/a.webp')
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
  })
})
