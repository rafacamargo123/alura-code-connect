import type { InputHTMLAttributes } from 'react'
import { Icon } from '../atoms/Icon.tsx'

type SearchBoxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> & {
  value: string
  onChange: (value: string) => void
}

/** Campo de busca do feed (a busca full text roda no backend). */
export function SearchBox({ value, onChange, className = '', ...props }: SearchBoxProps) {
  return (
    <form
      role="search"
      onSubmit={(event) => event.preventDefault()}
      className={`flex items-center gap-4 rounded bg-surface px-4 py-2 text-light-gray focus-within:outline-2 focus-within:outline-primary ${className}`}
    >
      <Icon name="search" className="size-8 shrink-0" />
      <input
        type="search"
        aria-label="Buscar posts"
        placeholder="Digite o que você procura"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-lg text-light-gray md:text-2xl outline-none placeholder:text-light-gray"
        {...props}
      />
    </form>
  )
}
