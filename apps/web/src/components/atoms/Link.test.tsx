import { render, screen } from '@testing-library/react'
import { Link } from './Link.tsx'

describe('Link', () => {
  it('renders an anchor with href', () => {
    render(<Link href="/x">Esqueci a senha</Link>)
    expect(screen.getByRole('link', { name: 'Esqueci a senha' })).toHaveAttribute('href', '/x')
  })

  it('applies primary variant and renders icon', () => {
    render(
      <Link href="/c" variant="primary" icon={<span data-testid="i" />}>
        Crie seu cadastro!
      </Link>,
    )
    expect(screen.getByRole('link')).toHaveClass('text-primary')
    expect(screen.getByTestId('i')).toBeInTheDocument()
  })
})
