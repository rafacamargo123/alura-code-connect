import { render, screen } from '@testing-library/react'
import { Text } from './Text.tsx'

describe('Text', () => {
  it('renders a paragraph and merges className', () => {
    render(<Text className="extra">Olá</Text>)
    const p = screen.getByText('Olá')
    expect(p.tagName).toBe('P')
    expect(p).toHaveClass('extra')
  })
})
