import { render, screen } from '@testing-library/react'
import { Label } from './Label.tsx'

describe('Label', () => {
  it('renders text and htmlFor', () => {
    render(<Label htmlFor="x">Senha</Label>)
    expect(screen.getByText('Senha')).toHaveAttribute('for', 'x')
  })
})
