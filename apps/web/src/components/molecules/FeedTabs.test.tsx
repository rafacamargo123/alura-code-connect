import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FeedTabs } from './FeedTabs.tsx'

describe('FeedTabs', () => {
  it('marks the selected tab', () => {
    render(<FeedTabs value="popular" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveAttribute('aria-selected', 'false')
  })

  it('reports the chosen tab', async () => {
    const onChange = vi.fn()
    render(<FeedTabs value="recent" onChange={onChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))
    expect(onChange).toHaveBeenCalledWith('popular')
  })
})
