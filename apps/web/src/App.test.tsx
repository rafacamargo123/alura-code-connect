import { render, screen } from '@testing-library/react'
import App from './App.tsx'

describe('App', () => {
  it('renders the login page', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })
})
