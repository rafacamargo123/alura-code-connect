import { useRef, type KeyboardEvent } from 'react'

type TabOption<T extends string> = { value: T; label: string }

type TabsProps<T extends string> = {
  /** Nome da lista de abas para leitores de tela. */
  label: string
  options: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  /** `id` do painel (`role="tabpanel"`) que as abas controlam; ele deve usar `aria-labelledby={tabId(panelId, value)}`. */
  panelId: string
}

/** `id` da aba de `value`, para o `aria-labelledby` do painel. */
export const tabId = (panelId: string, value: string) => `${panelId}-tab-${value}`

/**
 * Abas de texto centralizadas (a selecionada em verde e sublinhada), no padrão WAI-ARIA:
 * só a aba selecionada entra na ordem de tabulação; setas, Home e End trocam de aba.
 */
export function Tabs<T extends string>({ label, options, value, onChange, panelId }: TabsProps<T>) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const last = options.length - 1
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    tabs.current[next]?.focus()
    onChange(options[next]!.value)
  }

  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap justify-center gap-x-6 gap-y-2">
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(element) => {
              tabs.current[index] = element
            }}
            id={tabId(panelId, option.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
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
