import { render, screen } from '@testing-library/react'
import { FormHeader } from './FormHeader.tsx'

describe('FormHeader', () => {
  it('renders title as heading and subtitle', () => {
    render(<FormHeader title="Cadastro" subtitle="Olá!" />)
    expect(screen.getByRole('heading', { name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByText('Olá!')).toBeInTheDocument()
  })
})
