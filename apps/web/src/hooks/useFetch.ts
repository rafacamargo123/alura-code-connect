import { useCallback, useEffect, useState } from 'react'

type FetchState<T> = { data: T | undefined; error: unknown; loading: boolean }

/**
 * Busca dados ao montar e sempre que `deps` mudar, cancelando a requisição anterior.
 * `setData` permite atualizações otimistas locais sem nova ida à API.
 */
export function useFetch<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<FetchState<T>>({ data: undefined, error: undefined, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    // Marca o início da requisição; é sincronização com um sistema externo (a API).
    // oxlint-disable-next-line react/set-state-in-effect
    setState((current) => ({ ...current, error: undefined, loading: true }))
    fetcher(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, error: undefined, loading: false })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState((current) => ({ ...current, error, loading: false }))
      },
    )
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fetcher` é recriado a cada render; `deps` o representa.
  }, [...deps, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const setData = useCallback(
    (update: (current: T | undefined) => T | undefined) =>
      setState((current) => ({ ...current, data: update(current.data) })),
    [],
  )

  return { ...state, reload, setData }
}
