import { render, screen } from '@testing-library/react'
import { AuthTemplate, type AuthBanner } from './AuthTemplate.tsx'

const banner: AuthBanner = {
  src: '/b-1280.webp',
  srcSet: '/b-640.webp 640w, /b-1280.webp 1280w',
  alt: 'Banner',
  width: 1344,
  height: 896,
}

describe('AuthTemplate', () => {
  it('renders banner, children and footer', () => {
    render(
      <AuthTemplate banner={banner} footer={<span>rodapé</span>}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.getByAltText('Banner')).toHaveAttribute('src', '/b-1280.webp')
    expect(screen.getByText('conteúdo')).toBeInTheDocument()
    expect(screen.getByText('rodapé')).toBeInTheDocument()
  })

  it('renders the banner with intrinsic size, srcset and high fetch priority', () => {
    render(
      <AuthTemplate banner={banner}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    const img = screen.getByAltText('Banner')
    expect(img).toHaveAttribute('width', '1344')
    expect(img).toHaveAttribute('height', '896')
    expect(img).toHaveAttribute('srcset', '/b-640.webp 640w, /b-1280.webp 1280w')
    expect(img).toHaveAttribute('fetchpriority', 'high')
  })

  it('applies the banner className', () => {
    render(
      <AuthTemplate banner={{ ...banner, className: 'object-[51%_center]' }}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.getByAltText('Banner')).toHaveClass('object-[51%_center]')
  })

  it('renders the logo over the banner', () => {
    render(
      <AuthTemplate banner={banner}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
  })

  it('renders background decoration only when requested', () => {
    const { container, rerender } = render(
      <AuthTemplate banner={banner}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(container.querySelector('[aria-hidden="true"] img')).not.toBeInTheDocument()
    rerender(
      <AuthTemplate banner={banner} decorated>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(container.querySelector('[aria-hidden="true"] img')).toBeInTheDocument()
  })

  it('omits footer when not provided', () => {
    render(
      <AuthTemplate banner={banner}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })
})
