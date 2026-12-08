import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { tabId } from './tabId.ts'
import { Tabs } from './Tabs.tsx'

const options = [
  { value: 'a', label: 'Primeira' },
  { value: 'b', label: 'Segunda' },
  { value: 'c', label: 'Terceira' },
] as const

describe('Tabs', () => {
  it('names the tablist and marks the selected tab', () => {
    render(<Tabs label="Seções" options={options} value="b" onChange={() => {}} panelId="painel" />)
    expect(screen.getByRole('tablist', { name: 'Seções' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'false')
  })

  it('reports the chosen value', async () => {
    const onChange = vi.fn()
    render(<Tabs label="Seções" options={options} value="a" onChange={onChange} panelId="painel" />)
    await userEvent.click(screen.getByRole('tab', { name: 'Segunda' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('links every tab to the panel and only the selected one is tabbable', () => {
    render(<Tabs label="Seções" options={options} value="b" onChange={() => {}} panelId="painel" />)
    const selected = screen.getByRole('tab', { name: 'Segunda' })
    expect(selected).toHaveAttribute('id', tabId('painel', 'b'))
    expect(selected).toHaveAttribute('aria-controls', 'painel')
    expect(selected).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('tabindex', '-1')
  })

  it('moves between tabs with the arrow keys, Home and End', async () => {
    const onChange = vi.fn()
    render(<Tabs label="Seções" options={options} value="a" onChange={onChange} panelId="painel" />)

    await userEvent.tab()
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('b')

    await userEvent.keyboard('{End}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('a')
    await userEvent.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    await userEvent.keyboard('{Home}')
    expect(onChange).toHaveBeenLastCalledWith('a')
  })
})
