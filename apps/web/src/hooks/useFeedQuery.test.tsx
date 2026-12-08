import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { SEARCH_DEBOUNCE_MS, useFeedQuery } from './useFeedQuery.ts'

const wrapper =
  (route: string) =>
  ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>

describe('useFeedQuery', () => {
  afterEach(() => vi.useRealTimers())

  it('reads the query from the URL', () => {
    const { result } = renderHook(() => useFeedQuery(), {
      wrapper: wrapper('/?q=react&tags=css,ux&sort=popular&page=3'),
    })
    expect(result.current.query).toEqual({ q: 'react', tags: ['css', 'ux'], sort: 'popular', page: 3 })
    expect(result.current.searchText).toBe('react')
  })

  it('defaults to the recent tab on page 1', () => {
    const { result } = renderHook(() => useFeedQuery(), { wrapper: wrapper('/') })
    expect(result.current.query).toEqual({ q: undefined, tags: [], sort: 'recent', page: 1 })
  })

  it('debounces the search text before updating the query', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useFeedQuery(), { wrapper: wrapper('/?page=2') })

    act(() => result.current.setSearchText('slider'))
    expect(result.current.query.q).toBeUndefined()

    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })
    expect(result.current.query).toMatchObject({ q: 'slider', page: 1 })
  })

  it('toggles tags and clears every filter', () => {
    const { result } = renderHook(() => useFeedQuery(), { wrapper: wrapper('/?q=a&tags=react') })

    act(() => result.current.toggleTag('css'))
    expect(result.current.query.tags).toEqual(['react', 'css'])
    act(() => result.current.toggleTag('react'))
    expect(result.current.query.tags).toEqual(['css'])

    act(() => result.current.clearFilters())
    expect(result.current.query).toMatchObject({ q: undefined, tags: [] })
    expect(result.current.searchText).toBe('')
  })

  it('changes tab and page', () => {
    const { result } = renderHook(() => useFeedQuery(), { wrapper: wrapper('/?page=4') })

    act(() => result.current.setSort('popular'))
    expect(result.current.query).toMatchObject({ sort: 'popular', page: 1 })
    act(() => result.current.setPage(2))
    expect(result.current.query.page).toBe(2)
  })
})
