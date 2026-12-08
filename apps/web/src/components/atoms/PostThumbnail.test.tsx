import { fireEvent, render, screen } from '@testing-library/react'
import { PostThumbnail } from './PostThumbnail.tsx'

describe('PostThumbnail', () => {
  it('renders the image when there is a source', () => {
    render(<PostThumbnail src="http://files/a.png" alt="Capa do post" />)
    expect(screen.getByAltText('Capa do post')).toHaveAttribute('src', 'http://files/a.png')
    expect(screen.queryByRole('img', { name: 'Post sem imagem' })).not.toBeInTheDocument()
  })

  it('renders the placeholder when the post has no thumbnail', () => {
    render(<PostThumbnail src={null} />)
    expect(screen.getByRole('img', { name: 'Post sem imagem' })).toBeInTheDocument()
    expect(screen.getByText('Sem imagem')).toBeInTheDocument()
  })

  it('falls back to the placeholder when the image fails to load', () => {
    render(<PostThumbnail src="http://files/broken.png" alt="Capa" />)
    fireEvent.error(screen.getByAltText('Capa'))
    expect(screen.queryByAltText('Capa')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Post sem imagem' })).toBeInTheDocument()
  })

  it('uses the taller frame in the detail size', () => {
    const { container } = render(<PostThumbnail src={null} size="detail" />)
    expect(container.firstElementChild).toHaveClass('h-80')
  })

  it('rounds only the top corners unless it stands alone', () => {
    const { container, rerender } = render(<PostThumbnail src={null} />)
    expect(container.firstElementChild).toHaveClass('rounded-t-lg')
    rerender(<PostThumbnail src={null} rounded="all" />)
    expect(container.firstElementChild).toHaveClass('rounded-lg')
    expect(container.firstElementChild).not.toHaveClass('rounded-t-lg')
  })
})
