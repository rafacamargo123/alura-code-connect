import { render } from '@testing-library/react'
import { BackgroundDecoration } from './BackgroundDecoration.tsx'

describe('BackgroundDecoration', () => {
  it('renders two decorative link marks hidden from assistive tech', () => {
    const { container } = render(<BackgroundDecoration data-testid="bg" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('img')).toHaveLength(4)
  })
})
