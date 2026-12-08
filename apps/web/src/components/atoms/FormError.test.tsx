import { render, screen } from '@testing-library/react'
import { FormError } from './FormError.tsx'

describe('FormError', () => {
  it('renders the message as an alert', () => {
    render(<FormError>Email ou senha inválidos</FormError>)
    expect(screen.getByRole('alert')).toHaveTextContent('Email ou senha inválidos')
  })
})
