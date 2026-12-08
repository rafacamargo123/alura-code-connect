import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { FeedQuery, FeedSort } from '../services/postsService.ts'

export const SEARCH_DEBOUNCE_MS = 300

/**
 * Estado do feed (busca, tags, aba e página) guardado na URL, para o link ser compartilhável
 * e o botão voltar funcionar. A digitação na busca é atrasada para não consultar a API a cada tecla.
 */
export function useFeedQuery() {
  const [params, setParams] = useSearchParams()

  const urlQuery = params.get('q') ?? ''
  const tags = useMemo(() => (params.get('tags') ?? '').split(',').filter(Boolean), [params])
  const sort: FeedSort = params.get('sort') === 'popular' ? 'popular' : 'recent'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const update = useCallback(
    (changes: Record<string, string | null>, { resetPage = true } = {}) => {
      setParams((current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        if (resetPage) next.delete('page')
        return next
      })
    },
    [setParams],
  )

  // O campo de busca é controlado localmente; a URL (e a API) só acompanham após o debounce.
  const [searchText, setSearchText] = useState(urlQuery)
  const [syncedQuery, setSyncedQuery] = useState(urlQuery)
  if (syncedQuery !== urlQuery) {
    // A URL mudou por fora (voltar, link, "Limpar tudo"): o campo acompanha.
    setSyncedQuery(urlQuery)
    setSearchText(urlQuery)
  }
  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === urlQuery) return
    const id = setTimeout(() => update({ q: trimmed || null }), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchText, urlQuery, update])

  const query: FeedQuery = useMemo(
    () => ({ q: urlQuery || undefined, tags, sort, page }),
    [urlQuery, tags, sort, page],
  )

  return {
    query,
    searchText,
    setSearchText,
    toggleTag: (slug: string) =>
      update({ tags: (tags.includes(slug) ? tags.filter((t) => t !== slug) : [...tags, slug]).join(',') || null }),
    addTag: (slug: string) => update({ tags: tags.includes(slug) ? tags.join(',') : [...tags, slug].join(',') }),
    clearFilters: () => {
      setSearchText('')
      update({ q: null, tags: null })
    },
    setSort: (next: FeedSort) => update({ sort: next === 'recent' ? null : next }),
    setPage: (next: number) => update({ page: next > 1 ? String(next) : null }, { resetPage: false }),
  }
}
