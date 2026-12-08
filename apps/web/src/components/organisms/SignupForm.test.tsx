import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SignupForm } from './SignupForm.tsx'

describe('SignupForm', () => {
  it('renders heading, fields and submit button', () => {
    render(<SignupForm />)
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeInTheDocument()
  })

  it('submits typed values', async () => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Souza')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'secret123')
    await userEvent.click(screen.getByLabelText('Lembrar-me'))
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@example.com',
      password: 'secret123',
      remember: true,
    })
  })

  it('does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('requires a password of at least 8 characters', () => {
    render(<SignupForm />)
    expect(screen.getByLabelText('Senha')).toHaveAttribute('minlength', '8')
  })

  it('disables the button while submitting', () => {
    render(<SignupForm submitting />)
    expect(screen.getByRole('button', { name: 'Cadastrando...' })).toBeDisabled()
  })

  it('shows the error message', () => {
    render(<SignupForm error="Este email já está cadastrado." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Este email já está cadastrado.')
  })
})
