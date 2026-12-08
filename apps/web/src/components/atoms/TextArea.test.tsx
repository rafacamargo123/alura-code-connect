import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TextArea } from './TextArea.tsx'

describe('TextArea', () => {
  it('is a labelled multiline field', async () => {
    render(
      <>
        <label htmlFor="d">Descrição</label>
        <TextArea id="d" rows={3} />
      </>,
    )
    const field = screen.getByLabelText('Descrição')
    await userEvent.type(field, 'linha 1{enter}linha 2')
    expect(field).toHaveValue('linha 1\nlinha 2')
  })
})
