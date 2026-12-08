import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { TagInput } from './TagInput.tsx'

function Harness({ initial = [] as string[] }) {
  const [tags, setTags] = useState(initial)
  return <TagInput id="tags" label="Tags" value={tags} onChange={setTags} />
}

describe('TagInput', () => {
  it('adds a tag on Enter and clears the field', async () => {
    render(<Harness />)
    const field = screen.getByLabelText('Tags')
    await userEvent.type(field, 'React{Enter}')
    expect(screen.getByRole('button', { name: 'Remover tag React' })).toBeInTheDocument()
    expect(field).toHaveValue('')
  })

  it('adds a tag when the comma is typed and ignores duplicates', async () => {
    render(<Harness initial={['React']} />)
    await userEvent.type(screen.getByLabelText('Tags'), 'react,css,')
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Remover tag css' })).toBeInTheDocument()
  })

  it('removes a tag when its chip is clicked', async () => {
    render(<Harness initial={['React', 'CSS']} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remover tag React' }))
    expect(screen.queryByRole('button', { name: 'Remover tag React' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover tag CSS' })).toBeInTheDocument()
  })
})
