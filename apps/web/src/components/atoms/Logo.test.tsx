import { render, screen } from '@testing-library/react'
import { Logo } from './Logo.tsx'

describe('Logo', () => {
  it('renders an accessible logo made of its svg parts', () => {
    const { container } = render(<Logo className="x" />)
    const logo = screen.getByRole('img', { name: 'Code Connect' })
    expect(logo).toHaveClass('x')
    expect(container.querySelectorAll('img')).toHaveLength(3)
  })
})
