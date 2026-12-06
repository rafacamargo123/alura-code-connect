import { render, screen } from '@testing-library/react'
import { AuthTemplate } from './AuthTemplate.tsx'

describe('AuthTemplate', () => {
  it('renders banner, children and footer', () => {
    render(
      <AuthTemplate bannerSrc="/b.png" bannerAlt="Banner" footer={<span>rodapé</span>}>
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.getByAltText('Banner')).toHaveAttribute('src', '/b.png')
    expect(screen.getByText('conteúdo')).toBeInTheDocument()
    expect(screen.getByText('rodapé')).toBeInTheDocument()
  })

  it('omits footer when not provided', () => {
    render(
      <AuthTemplate bannerSrc="/b.png" bannerAlt="Banner">
        <span>conteúdo</span>
      </AuthTemplate>,
    )
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })
})
