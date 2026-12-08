import { render, screen } from '@testing-library/react'
import { ProfileStats } from './ProfileStats.tsx'

describe('ProfileStats', () => {
  it('shows the projects and connections counters', () => {
    render(<ProfileStats postCount={3} followerCount={25} />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('3 Projetos')
    expect(items[1]).toHaveTextContent('25 Conexões')
  })

  it('uses the singular for one', () => {
    render(<ProfileStats postCount={1} followerCount={1} />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('1 Projeto')
    expect(items[0]).not.toHaveTextContent('Projetos')
    expect(items[1]).toHaveTextContent('1 Conexão')
    expect(items[1]).not.toHaveTextContent('Conexões')
  })
})
