import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { ActionCounter } from './ActionCounter.tsx'

describe('ActionCounter', () => {
  it('shows the count and exposes it in the accessible name', async () => {
    const onClick = vi.fn()
    renderWithProviders(<ActionCounter icon="code" label="Curtir" count={12} onClick={onClick} pressed={false} />)
    const button = screen.getByRole('button', { name: 'Curtir 12' })
    expect(button).toHaveTextContent('12')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('reflects the pressed state', () => {
    renderWithProviders(<ActionCounter icon="code" label="Curtir" count={1} pressed />)
    expect(screen.getByRole('button', { name: 'Curtir 1' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders a link when it has a destination', () => {
    renderWithProviders(<ActionCounter icon="chat" label="Comentários" count={3} to="/posts/1#comentarios" />)
    expect(screen.getByRole('link', { name: 'Comentários 3' })).toHaveAttribute('href', '/posts/1#comentarios')
  })
})
