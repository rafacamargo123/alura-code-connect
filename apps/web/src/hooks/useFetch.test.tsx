import { act, renderHook, waitFor } from '@testing-library/react'
import { useFetch } from './useFetch.ts'

describe('useFetch', () => {
  it('loads data and exposes it', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.resolve('ok'), []))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.data).toBe('ok'))
    expect(result.current.loading).toBe(false)
  })

  it('exposes errors and can reload', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('again')
    const { result } = renderHook(() => useFetch(fetcher, []))
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error))

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.data).toBe('again'))
    expect(result.current.error).toBeUndefined()
  })

  it('refetches when deps change and aborts the previous request', async () => {
    const signals: AbortSignal[] = []
    const fetcher = (signal: AbortSignal) => {
      signals.push(signal)
      return Promise.resolve(signals.length)
    }
    const { result, rerender } = renderHook(({ id }) => useFetch(fetcher, [id]), { initialProps: { id: 1 } })
    await waitFor(() => expect(result.current.data).toBe(1))

    rerender({ id: 2 })
    await waitFor(() => expect(result.current.data).toBe(2))
    expect(signals[0]?.aborted).toBe(true)
  })

  it('allows optimistic local updates', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.resolve(1), []))
    await waitFor(() => expect(result.current.data).toBe(1))
    act(() => result.current.setData((n) => (n ?? 0) + 1))
    expect(result.current.data).toBe(2)
  })
})
