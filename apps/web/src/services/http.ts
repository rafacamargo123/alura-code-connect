import axios, { AxiosError } from 'axios'
import { tokenStorage } from './tokenStorage.ts'

/** Erro normalizado a partir de uma resposta `application/problem+json` (RFC 9457). */
export class ApiError extends Error {
  readonly status: number | null
  readonly title: string
  readonly detail?: string
  readonly errors: string[]

  constructor(init: { status: number | null; title: string; detail?: string; errors?: string[] }) {
    super(init.detail ?? init.title)
    this.name = 'ApiError'
    this.status = init.status
    this.title = init.title
    this.detail = init.detail
    this.errors = init.errors ?? []
  }

  /** Sem resposta do servidor (rede indisponível, timeout...). */
  get isNetworkError(): boolean {
    return this.status === null
  }
}

type ProblemDetails = { title?: string; status?: number; detail?: string; errors?: string[] }

let unauthorizedHandler: (() => void) | null = null

/** Chamado quando uma requisição autenticada recebe 401 (token inválido/expirado). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!(error instanceof AxiosError)) throw error
    const { response } = error
    if (!response) {
      throw new ApiError({ status: null, title: 'Network Error', detail: error.message })
    }
    const problem = (response.data ?? {}) as ProblemDetails
    // Só trata como sessão expirada se a requisição levava token (401 do login é credencial inválida).
    if (response.status === 401 && error.config?.headers.has('Authorization')) {
      tokenStorage.clear()
      unauthorizedHandler?.()
    }
    throw new ApiError({
      status: response.status,
      title: problem.title ?? response.statusText,
      detail: problem.detail,
      errors: problem.errors,
    })
  },
)
