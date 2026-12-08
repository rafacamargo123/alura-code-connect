import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TagFilterBar } from './TagFilterBar.tsx'

const react = { name: 'React', slug: 'react' }
const css = { name: 'CSS', slug: 'css' }

describe('TagFilterBar', () => {
  it('lists active filters and the suggestions that are not active yet', () => {
    render(<TagFilterBar active={[react]} suggestions={[react, css]} onToggle={() => {}} onClear={() => {}} canClear />)
    expect(screen.getByRole('button', { name: 'Remover filtro React' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtrar por CSS' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Filtrar por React' })).not.toBeInTheDocument()
  })

  it('toggles a tag when it is clicked', async () => {
    const onToggle = vi.fn()
    render(<TagFilterBar active={[react]} suggestions={[css]} onToggle={onToggle} onClear={() => {}} canClear />)
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar por CSS' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro React' }))
    expect(onToggle).toHaveBeenNthCalledWith(1, 'css')
    expect(onToggle).toHaveBeenNthCalledWith(2, 'react')
  })

  it('shows "Limpar tudo" only when there is something to clear', async () => {
    const onClear = vi.fn()
    const { rerender } = render(
      <TagFilterBar active={[]} suggestions={[]} onToggle={() => {}} onClear={onClear} canClear={false} />,
    )
    expect(screen.queryByRole('button', { name: 'Limpar tudo' })).not.toBeInTheDocument()

    rerender(<TagFilterBar active={[react]} suggestions={[]} onToggle={() => {}} onClear={onClear} canClear />)
    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }))
    expect(onClear).toHaveBeenCalledOnce()
  })
})
