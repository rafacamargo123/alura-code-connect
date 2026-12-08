import { screen } from '@testing-library/react'
import App from './App.tsx'
import { makeAuth, renderWithProviders } from './test/renderWithProviders.tsx'

const user = { id: '1', name: 'Ana', email: 'ana@example.com', createdAt: '2026-01-01T00:00:00Z' }

describe('App', () => {
  it('redirects anonymous users to the login page', () => {
    renderWithProviders(<App />, { route: '/' })
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders the signup page on /cadastro', () => {
    renderWithProviders(<App />, { route: '/cadastro' })
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
  })

  it('renders the home page for authenticated users', () => {
    renderWithProviders(<App />, { route: '/', auth: makeAuth({ status: 'authenticated', user }) })
    expect(screen.getByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login', () => {
    renderWithProviders(<App />, { route: '/login', auth: makeAuth({ status: 'authenticated', user }) })
    expect(screen.getByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument()
  })

  it('shows a loading state while the session is restored', () => {
    renderWithProviders(<App />, { route: '/', auth: makeAuth({ status: 'loading' }) })
    expect(screen.getByRole('status')).toHaveTextContent('Carregando...')
  })
})
