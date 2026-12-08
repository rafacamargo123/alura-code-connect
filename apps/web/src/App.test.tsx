import { render, screen } from '@testing-library/react'
import App from './App.tsx'

describe('App', () => {
  afterEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('renders the login page by default', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders the signup page on /cadastro', () => {
    window.history.pushState({}, '', '/cadastro')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
  })
})
