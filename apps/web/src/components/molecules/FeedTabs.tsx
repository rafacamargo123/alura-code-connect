import type { FeedSort } from '../../services/postsService.ts'

const tabs: { value: FeedSort; label: string }[] = [
  { value: 'recent', label: 'Recentes' },
  { value: 'popular', label: 'Populares' },
]

type FeedTabsProps = {
  value: FeedSort
  onChange: (value: FeedSort) => void
}

/** Abas de ordenação do feed. */
export function FeedTabs({ value, onChange }: FeedTabsProps) {
  return (
    <div role="tablist" aria-label="Ordenar posts" className="flex justify-center gap-6">
      {tabs.map((tab) => {
        const selected = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={`cursor-pointer px-1 text-2xl ${
              selected ? 'font-semibold text-primary underline' : 'text-mid-gray hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
