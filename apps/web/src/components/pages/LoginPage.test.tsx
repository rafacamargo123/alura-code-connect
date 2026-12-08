import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { ApiError } from '../../services/http.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { LoginPage } from './LoginPage.tsx'

function renderPage(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>home route</p>} />
      <Route path="/cadastro" element={<p>signup route</p>} />
    </Routes>,
    { route: '/login', auth },
  )
}

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
  await userEvent.type(screen.getByLabelText('Senha'), 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Login' }))
}

describe('LoginPage', () => {
  it('renders login form, social login and signup link', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Github')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Gmail')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crie seu cadastro!' })).toHaveAttribute('href', '/cadastro')
    expect(screen.getByAltText(/Mulher sorrindo/)).toHaveAttribute('src', '/banner-login-1280.webp')
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })

  it('logs in and navigates home', async () => {
    const auth = makeAuth()
    renderPage(auth)
    await fillAndSubmit()
    expect(auth.login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret123', remember: false })
    expect(await screen.findByText('home route')).toBeInTheDocument()
  })

  it('shows an error when credentials are invalid', async () => {
    const login = vi.fn().mockRejectedValue(new ApiError({ status: 401, title: 'Unauthorized' }))
    renderPage(makeAuth({ login }))
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou senha inválidos.')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled())
  })

  it('navigates to signup through the link', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('link', { name: 'Crie seu cadastro!' }))
    expect(screen.getByText('signup route')).toBeInTheDocument()
  })
})
