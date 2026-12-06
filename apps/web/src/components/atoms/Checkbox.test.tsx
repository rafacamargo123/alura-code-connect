import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Checkbox } from './Checkbox.tsx'

describe('Checkbox', () => {
  it('renders with label and toggles', async () => {
    const onChange = vi.fn()
    render(<Checkbox id="r" label="Lembrar-me" onChange={onChange} />)
    const box = screen.getByLabelText('Lembrar-me')
    expect(box).not.toBeChecked()
    await userEvent.click(box)
    expect(box).toBeChecked()
    expect(onChange).toHaveBeenCalledOnce()
  })
})
