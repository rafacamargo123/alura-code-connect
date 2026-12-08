import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { SearchBox } from './SearchBox.tsx'

function Harness({ onChange }: { onChange: (v: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <SearchBox
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('SearchBox', () => {
  it('is a labelled search landmark with a placeholder', () => {
    render(<SearchBox value="" onChange={() => {}} />)
    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Buscar posts' })).toHaveAttribute(
      'placeholder',
      'Digite o que você procura',
    )
  })

  it('reports what the user types', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByRole('searchbox'), 'react')
    expect(onChange).toHaveBeenLastCalledWith('react')
  })
})
