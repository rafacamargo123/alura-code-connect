import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tag } from './Tag.tsx'

describe('Tag', () => {
  it('renders plain text when it is not interactive', () => {
    render(<Tag>React</Tag>)
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('becomes a button with an accessible name when clickable', async () => {
    const onClick = vi.fn()
    render(
      <Tag variant="active" icon="close" onClick={onClick} aria-label="Remover filtro Front-end">
        Front-end
      </Tag>,
    )
    const button = screen.getByRole('button', { name: 'Remover filtro Front-end' })
    expect(button).toHaveClass('bg-field')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
