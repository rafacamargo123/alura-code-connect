import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RememberForgotRow } from './RememberForgotRow.tsx'

describe('RememberForgotRow', () => {
  it('renders checkbox and forgot link', () => {
    render(<RememberForgotRow forgotHref="/esqueci" />)
    expect(screen.getByLabelText('Lembrar-me')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Esqueci a senha' })).toHaveAttribute('href', '/esqueci')
  })

  it('passes checkbox props', async () => {
    const onChange = vi.fn()
    render(<RememberForgotRow checkboxProps={{ onChange }} />)
    await userEvent.click(screen.getByLabelText('Lembrar-me'))
    expect(onChange).toHaveBeenCalledOnce()
  })
})
