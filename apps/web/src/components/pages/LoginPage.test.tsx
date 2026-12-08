import { render, screen } from '@testing-library/react'
import { LoginPage } from './LoginPage.tsx'

describe('LoginPage', () => {
  it('renders login form, social login and signup link', () => {
    render(<LoginPage />)
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Github')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Gmail')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crie seu cadastro!' })).toHaveAttribute('href', '/cadastro')
    expect(screen.getByAltText(/Mulher sorrindo/)).toHaveAttribute('src', '/banner-login-1280.webp')
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })
})
