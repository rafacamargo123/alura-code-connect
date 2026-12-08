import { render } from '@testing-library/react'
import { Icon } from './Icon.tsx'

describe('Icon', () => {
  it('renders a decorative svg with the icon path', () => {
    const { container } = render(<Icon name="search" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveClass('size-6')
    expect(svg?.querySelector('path')?.getAttribute('d')).toMatch(/^M15\.5 14h/)
  })

  it('accepts a custom size class', () => {
    const { container } = render(<Icon name="close" className="size-8" />)
    expect(container.querySelector('svg')).toHaveClass('size-8')
  })
})
