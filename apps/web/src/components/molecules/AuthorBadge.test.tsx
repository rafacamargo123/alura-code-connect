import { render, screen } from '@testing-library/react'
import { AuthorBadge } from './AuthorBadge.tsx'

describe('AuthorBadge', () => {
  it('shows the author handle', () => {
    render(<AuthorBadge name="julio" />)
    expect(screen.getByText('@julio')).toBeInTheDocument()
  })
})
