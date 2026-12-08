import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button.tsx'
import { buttonClasses } from './buttonClasses.ts'

describe('Button', () => {
  it('renders children and icon', () => {
    render(<Button icon={<span data-testid="icon" />}>Login</Button>)
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  it('calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Login</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not fire when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Login
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('renders the outline, neutral and dark variants and the small size', () => {
    render(
      <>
        <Button variant="outline">Descartar</Button>
        <Button variant="neutral">Carregar</Button>
        <Button variant="dark" size="sm">
          Cancelar
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass('border-surface', 'py-1')
    expect(screen.getByRole('button', { name: 'Descartar' })).toHaveClass('border-primary')
    expect(screen.getByRole('button', { name: 'Carregar' })).toHaveClass('border-mid-gray')
    expect(screen.getByRole('button', { name: 'Descartar' })).not.toHaveClass('bg-primary')
  })

  it('renders the compact size', () => {
    render(<Button size="compact">Seguir</Button>)
    expect(screen.getByRole('button', { name: 'Seguir' })).toHaveClass('px-4', 'py-3', 'text-lg')
  })

  it('is full width by default and can shrink to its content', () => {
    render(
      <>
        <Button>Largo</Button>
        <Button fullWidth={false}>Curto</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Largo' })).toHaveClass('w-full')
    expect(screen.getByRole('button', { name: 'Curto' })).toHaveClass('w-auto')
  })

  it('shares its classes with links styled as buttons', () => {
    render(
      <a href="/x" className={buttonClasses({ variant: 'neutral', size: 'compact', fullWidth: false })}>
        Editar
      </a>,
    )
    render(
      <Button variant="neutral" size="compact" fullWidth={false}>
        Seguir
      </Button>,
    )
    expect(screen.getByRole('link', { name: 'Editar' }).className).toBe(screen.getByRole('button', { name: 'Seguir' }).className.trim())
  })
})
