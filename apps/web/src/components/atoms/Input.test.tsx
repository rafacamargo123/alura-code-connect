import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from './Input.tsx'

describe('Input', () => {
  it('renders with placeholder and accepts typing', async () => {
    const onChange = vi.fn()
    render(<Input placeholder="usuario123" onChange={onChange} />)
    const input = screen.getByPlaceholderText('usuario123')
    await userEvent.type(input, 'abc')
    expect(input).toHaveValue('abc')
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('forwards type', () => {
    render(<Input type="password" aria-label="senha" />)
    expect(screen.getByLabelText('senha')).toHaveAttribute('type', 'password')
  })
})
