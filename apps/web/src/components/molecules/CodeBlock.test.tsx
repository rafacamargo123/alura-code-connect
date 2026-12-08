import { render, screen } from '@testing-library/react'
import { CodeBlock } from './CodeBlock.tsx'

describe('CodeBlock', () => {
  it('renders the code preserving line breaks, under a heading', () => {
    render(<CodeBlock code={'const a = 1\nconst b = 2'} />)
    expect(screen.getByRole('heading', { name: 'Código:' })).toBeInTheDocument()
    expect(screen.getByText(/const a = 1/).tagName).toBe('CODE')
    expect(screen.getByText(/const b = 2/)).toBeInTheDocument()
  })

  it('renders nothing without code', () => {
    const { container } = render(<CodeBlock code={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
