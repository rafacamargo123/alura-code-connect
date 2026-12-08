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

  it('shows the photo instead of the initial when there is one', () => {
    const { container } = render(<Avatar name="julio" src="http://files/avatars/a.webp" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'http://files/avatars/a.webp')
    expect(container.firstElementChild).not.toHaveTextContent('J')
  })

  it('lazy-loads the small photo and reserves its space', () => {
    const { container } = render(<Avatar name="julio" src="http://files/avatars/a.webp" />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
    expect(img).toHaveAttribute('width', '32')
    expect(img).toHaveAttribute('height', '32')
  })

  it('loads the profile photo eagerly', () => {
    const { container } = render(<Avatar name="julio" src="http://files/avatars/a.webp" size="xl" />)
    expect(container.querySelector('img')).toHaveAttribute('loading', 'eager')
  })

  it('falls back to the initial when the photo is null', () => {
    const { container } = render(<Avatar name="julio" src={null} />)
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveTextContent('J')
  })

  it('has a larger size for the profile header', () => {
    const { container } = render(<Avatar name="julio" size="xl" />)
    expect(container.firstElementChild).toHaveClass('md:size-64')
  })
})
