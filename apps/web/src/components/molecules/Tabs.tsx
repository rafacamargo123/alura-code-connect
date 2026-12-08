type TabOption<T extends string> = { value: T; label: string }

type TabsProps<T extends string> = {
  /** Nome da lista de abas para leitores de tela. */
  label: string
  options: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** Abas de texto centralizadas (a selecionada em verde e sublinhada). */
export function Tabs<T extends string>({ label, options, value, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap justify-center gap-x-6 gap-y-2">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={`cursor-pointer px-1 text-2xl ${
              selected ? 'font-semibold text-primary underline' : 'text-mid-gray hover:text-text'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
