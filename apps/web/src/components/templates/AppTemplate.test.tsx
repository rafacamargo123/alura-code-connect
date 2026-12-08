import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { AppTemplate } from './AppTemplate.tsx'

describe('AppTemplate', () => {
  it('renders the side menu next to the page content', () => {
    renderWithProviders(
      <AppTemplate>
        <p>conteúdo da página</p>
      </AppTemplate>,
    )
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('conteúdo da página')
  })
})
