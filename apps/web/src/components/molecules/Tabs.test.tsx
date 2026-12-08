import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tabs } from './Tabs.tsx'

const options = [
  { value: 'a', label: 'Primeira' },
  { value: 'b', label: 'Segunda' },
] as const

describe('Tabs', () => {
  it('names the tablist and marks the selected tab', () => {
    render(<Tabs label="Seções" options={options} value="b" onChange={() => {}} />)
    expect(screen.getByRole('tablist', { name: 'Seções' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'false')
  })

  it('reports the chosen value', async () => {
    const onChange = vi.fn()
    render(<Tabs label="Seções" options={options} value="a" onChange={onChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Segunda' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })
})
