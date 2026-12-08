import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FeedTabs } from './FeedTabs.tsx'

describe('FeedTabs', () => {
  it('marks the selected tab', () => {
    render(<FeedTabs value="popular" onChange={() => {}} panelId="posts" />)
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveAttribute('aria-selected', 'false')
  })

  it('reports the chosen tab', async () => {
    const onChange = vi.fn()
    render(<FeedTabs value="recent" onChange={onChange} panelId="posts" />)
    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))
    expect(onChange).toHaveBeenCalledWith('popular')
  })

  it('points the tabs at the panel they control', () => {
    render(<FeedTabs value="recent" onChange={() => {}} panelId="posts" />)
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveAttribute('aria-controls', 'posts')
  })
})
