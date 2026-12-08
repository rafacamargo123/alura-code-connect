import { render } from '@testing-library/react'
import { LogoMark } from './LogoMark.tsx'

describe('LogoMark', () => {
  it('renders the decorative icon made of its svg parts', () => {
    const { container } = render(<LogoMark className="x" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstElementChild).toHaveClass('x')
    expect(container.querySelectorAll('img')).toHaveLength(2)
  })
})
