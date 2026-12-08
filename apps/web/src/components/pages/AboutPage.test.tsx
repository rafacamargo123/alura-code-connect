import { screen } from '@testing-library/react'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { AboutPage } from './AboutPage.tsx'

describe('AboutPage', () => {
  it('has the welcome title and the section headings in order', () => {
    renderWithProviders(<AboutPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Bem-Vindo ao CodeConnect!' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Nossa Missão' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Junte-se a Nós!' })).toBeInTheDocument()
    expect(screen.getByText('Onde a comunidade e o código se unem!')).toBeInTheDocument()
  })

  it('shows both images with alternative text and responsive sources', () => {
    renderWithProviders(<AboutPage />)
    expect(screen.getByAltText(/Cérebro digital/)).toHaveAttribute('srcset', expect.stringContaining('640w'))
    expect(screen.getByAltText(/Pessoa de óculos/)).toHaveAttribute('src', '/about-mission-1024.webp')
  })

  it('closes with the tagline next to the logo mark', () => {
    renderWithProviders(<AboutPage />)
    expect(screen.getByText(/Juntos, vamos transformar ideias/)).toBeInTheDocument()
  })
})
