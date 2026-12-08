import { useState, type KeyboardEvent } from 'react'
import { Input } from '../atoms/Input.tsx'
import { Label } from '../atoms/Label.tsx'
import { Tag } from '../atoms/Tag.tsx'

type TagInputProps = {
  id: string
  label: string
  value: string[]
  onChange: (tags: string[]) => void
  max?: number
}

/** Campo de tags: Enter (ou vírgula) adiciona; cada tag adicionada vira um chip que remove ao clicar. */
export function TagInput({ id, label, value, onChange, max = 10 }: TagInputProps) {
  const [text, setText] = useState('')

  function commit() {
    const name = text.trim().replace(/,$/, '').trim()
    setText('')
    if (!name || value.length >= max) return
    if (value.some((tag) => tag.toLowerCase() === name.toLowerCase())) return
    onChange([...value, name])
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit()
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commit}
        placeholder="Digite e pressione Enter"
      />
      {value.length > 0 && (
        <ul aria-label="Tags adicionadas" className="flex flex-wrap gap-4">
          {value.map((tag) => (
            <li key={tag}>
              <Tag variant="active" icon="close" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remover tag ${tag}`}>
                {tag}
              </Tag>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
