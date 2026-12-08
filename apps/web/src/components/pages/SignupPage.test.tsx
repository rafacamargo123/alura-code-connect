import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { ApiError } from '../../services/http.ts'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { SignupPage } from './SignupPage.tsx'

function renderPage(auth = makeAuth()) {
  return renderWithProviders(
    <Routes>
      <Route path="/cadastro" element={<SignupPage />} />
      <Route path="/" element={<p>home route</p>} />
      <Route path="/login" element={<p>login route</p>} />
    </Routes>,
    { route: '/cadastro', auth },
  )
}

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
  await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
  await userEvent.type(screen.getByLabelText('Senha'), 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
}

describe('SignupPage', () => {
  it('renders signup form, social login and login link', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Github')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Gmail')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
    expect(screen.getByAltText(/Mulher programando/)).toHaveAttribute('src', '/banner-cadastro-1280.webp')
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })

  it('registers and navigates home', async () => {
    const auth = makeAuth()
    renderPage(auth)
    await fillAndSubmit()
    expect(auth.register).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'secret123',
      remember: false,
    })
    expect(await screen.findByText('home route')).toBeInTheDocument()
  })

  it('shows an error when the email is already registered', async () => {
    const register = vi.fn().mockRejectedValue(new ApiError({ status: 409, title: 'Conflict' }))
    renderPage(makeAuth({ register }))
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Este email já está cadastrado.')
  })

  it('navigates to login through the link', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('link', { name: 'Faça seu login!' }))
    expect(screen.getByText('login route')).toBeInTheDocument()
  })
})
