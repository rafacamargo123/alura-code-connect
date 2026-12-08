import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CommentForm } from './CommentForm.tsx'

describe('CommentForm', () => {
  it('submits the trimmed text and clears the field', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<CommentForm label="Escreva um comentário" onSubmit={onSubmit} />)
    const field = screen.getByRole('textbox', { name: 'Escreva um comentário' })

    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled()
    await userEvent.type(field, '  Muito bom!  ')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(onSubmit).toHaveBeenCalledWith('Muito bom!')
    expect(field).toHaveValue('')
  })

  it('keeps the text and shows an error when sending fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('boom'))
    render(<CommentForm label="Comentar" onSubmit={onSubmit} />)

    await userEvent.type(screen.getByRole('textbox'), 'oi')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar')
    expect(screen.getByRole('textbox')).toHaveValue('oi')
  })

  it('offers a cancel action and an initial value', async () => {
    const onCancel = vi.fn()
    render(<CommentForm label="Responder" onSubmit={vi.fn()} onCancel={onCancel} initialValue="@ana " />)
    expect(screen.getByRole('textbox')).toHaveValue('@ana ')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })
})
