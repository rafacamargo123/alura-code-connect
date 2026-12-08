import { render } from '@testing-library/react'
import { Avatar } from './Avatar.tsx'

describe('Avatar', () => {
  it('shows the uppercase initial and is hidden from assistive tech', () => {
    const { container } = render(<Avatar name="julio" />)
    const avatar = container.firstElementChild
    expect(avatar).toHaveTextContent('J')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
  })

  it('ignores a leading @', () => {
    const { container } = render(<Avatar name="@marcia" />)
    expect(container.firstElementChild).toHaveTextContent('M')
  })
})
