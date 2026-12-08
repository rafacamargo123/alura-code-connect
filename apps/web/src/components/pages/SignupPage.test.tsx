import { render, screen } from '@testing-library/react'
import { SignupPage } from './SignupPage.tsx'

describe('SignupPage', () => {
  it('renders signup form, social login and login link', () => {
    render(<SignupPage />)
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Github')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Gmail')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
    expect(screen.getByAltText(/Mulher programando/)).toHaveAttribute('src', '/banner-cadastro-1280.webp')
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })
})
