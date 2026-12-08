import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { AuthorBadge } from './AuthorBadge.tsx'

describe('AuthorBadge', () => {
  it('shows the author handle as a link to their profile', () => {
    renderWithProviders(<AuthorBadge id="u1" name="julio" />)
    expect(screen.getByRole('link', { name: '@julio' })).toHaveAttribute('href', '/perfil/u1')
  })

  it('shows the author photo when there is one', () => {
    const { container } = renderWithProviders(<AuthorBadge id="u1" name="julio" avatarUrl="http://files/a.webp" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'http://files/a.webp')
  })
})
