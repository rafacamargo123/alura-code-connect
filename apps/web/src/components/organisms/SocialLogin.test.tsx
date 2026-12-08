import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SocialLogin } from './SocialLogin.tsx'

describe('SocialLogin', () => {
  it('renders divider and default providers', () => {
    render(<SocialLogin />)
    expect(screen.getByText('ou entre com outras contas')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Github')).toBeInTheDocument()
    expect(screen.getByAltText('Entrar com Gmail')).toBeInTheDocument()
  })

  it('sets intrinsic dimensions on the default provider icons', () => {
    render(<SocialLogin />)
    expect(screen.getByAltText('Entrar com Github')).toHaveAttribute('width', '40')
    expect(screen.getByAltText('Entrar com Github')).toHaveAttribute('height', '55')
    expect(screen.getByAltText('Entrar com Gmail')).toHaveAttribute('width', '33')
    expect(screen.getByAltText('Entrar com Gmail')).toHaveAttribute('height', '51')
  })

  it('calls onSelect with provider id', async () => {
    const onSelect = vi.fn()
    render(<SocialLogin onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Gmail' }))
    expect(onSelect).toHaveBeenCalledWith('gmail')
  })

  it('supports custom providers', () => {
    render(<SocialLogin providers={[{ id: 'x', name: 'X', imageSrc: '/x.png' }]} />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
