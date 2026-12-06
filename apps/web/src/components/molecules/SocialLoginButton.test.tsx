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
})
