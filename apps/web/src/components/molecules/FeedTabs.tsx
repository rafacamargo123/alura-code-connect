import type { FeedSort } from '../../services/postsService.ts'
import { Tabs } from './Tabs.tsx'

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
  return <Tabs label="Ordenar posts" options={tabs} value={value} onChange={onChange} />
}
