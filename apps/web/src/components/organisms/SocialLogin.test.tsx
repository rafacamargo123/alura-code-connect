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
