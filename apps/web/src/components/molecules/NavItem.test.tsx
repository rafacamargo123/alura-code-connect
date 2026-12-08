import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { NavItem } from './NavItem.tsx'

describe('NavItem', () => {
  it('renders a link and marks the active page', () => {
    renderWithProviders(
      <NavItem icon="feed" to="/" active>
        Feed
      </NavItem>,
    )
    const link = screen.getByRole('link', { name: 'Feed' })
    expect(link).toHaveAttribute('href', '/')
    expect(link).toHaveAttribute('aria-current', 'page')
  })

  it('renders a button when there is no destination', async () => {
    const onClick = vi.fn()
    renderWithProviders(
      <NavItem icon="logout" onClick={onClick}>
        Sair
      </NavItem>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('renders a disabled item that cannot be activated', async () => {
    const onClick = vi.fn()
    renderWithProviders(
      <NavItem icon="info" disabled onClick={onClick}>
        Sobre nós
      </NavItem>,
    )
    const item = screen.getByRole('button', { name: 'Sobre nós' })
    expect(item).toBeDisabled()
    await userEvent.click(item)
    expect(onClick).not.toHaveBeenCalled()
  })
})
