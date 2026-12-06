import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormField } from './FormField.tsx'

describe('FormField', () => {
  it('associates label with input', async () => {
    render(<FormField id="email" label="Email ou usuário" />)
    const input = screen.getByLabelText('Email ou usuário')
    await userEvent.type(input, 'abc')
    expect(input).toHaveValue('abc')
  })

  it('forwards input props', () => {
    render(<FormField id="pw" label="Senha" type="password" required />)
    const input = screen.getByLabelText('Senha')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toBeRequired()
  })
})
