import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SocialLoginButton } from './SocialLoginButton.tsx'

describe('SocialLoginButton', () => {
  it('renders image with alt and handles click', async () => {
    const onClick = vi.fn()
    render(<SocialLoginButton imageSrc="/github.png" alt="Entrar com Github" onClick={onClick} />)
    expect(screen.getByAltText('Entrar com Github')).toHaveAttribute('src', '/github.png')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Github' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('sets intrinsic width and height on the image', () => {
    render(<SocialLoginButton imageSrc="/github.png" alt="Entrar com Github" imageWidth={40} imageHeight={55} />)
    const img = screen.getByAltText('Entrar com Github')
    expect(img).toHaveAttribute('width', '40')
    expect(img).toHaveAttribute('height', '55')
  })

  it('shows the optional caption without changing the accessible name', () => {
    render(<SocialLoginButton imageSrc="/github.png" alt="Entrar com Github" label="Github" />)
    expect(screen.getByText('Github')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Github' })).toBeInTheDocument()
  })
})
