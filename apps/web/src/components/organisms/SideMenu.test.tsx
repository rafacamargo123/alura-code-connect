import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { SideMenu } from './SideMenu.tsx'

const user = { id: '1', name: 'Ana', email: 'ana@example.com', createdAt: '2026-01-01T00:00:00Z' }

describe('SideMenu', () => {
  it('shows "Login" instead of "Sair" for visitors', () => {
    renderWithProviders(<SideMenu />)
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('shows "Sair" instead of "Login" for signed-in users and logs out', async () => {
    const auth = makeAuth({ status: 'authenticated', user })
    renderWithProviders(<SideMenu />, { auth })
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(auth.logout).toHaveBeenCalledOnce()
  })

  it('shows neither while the session is being restored', () => {
    renderWithProviders(<SideMenu />, { auth: makeAuth({ status: 'loading' }) })
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('links to publishing and the feed, with the logo and unavailable sections disabled', () => {
    renderWithProviders(<SideMenu />, { route: '/posts/abc' })
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Publicar' })).toHaveAttribute('href', '/publicar')
    expect(screen.getByRole('link', { name: 'Feed' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Code Connect' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('button', { name: 'Perfil' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Sobre nós' })).not.toHaveAttribute('aria-current')
  })

  it('links to the about page and marks it as current there', () => {
    renderWithProviders(<SideMenu />, { route: '/sobre-nos' })
    const about = screen.getByRole('link', { name: 'Sobre nós' })
    expect(about).toHaveAttribute('href', '/sobre-nos')
    expect(about).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Feed' })).not.toHaveAttribute('aria-current')
  })
})
