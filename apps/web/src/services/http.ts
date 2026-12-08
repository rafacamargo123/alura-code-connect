import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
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

const baseURL = import.meta.env.VITE_API_URL ?? ''

/** Cliente sem interceptors, para as chamadas que gerenciam a própria sessão (refresh e logout). */
export const plainHttp = axios.create({ baseURL, headers: { Accept: 'application/json' } })

export const http = axios.create({ baseURL, headers: { Accept: 'application/json' } })

type TokenResponse = { accessToken: string; refreshToken: string; expiresIn: number }

async function requestRefresh(rejected?: string): Promise<string | null> {
  // Outra aba pode ter renovado enquanto esperávamos o lock (`rejected` é o token que o servidor recusou).
  const current = tokenStorage.get()
  if (current && current !== rejected) return current
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return null
  try {
    const { data } = await plainHttp.post<TokenResponse>('/v1/tokens/refresh', { refreshToken })
    tokenStorage.update(data)
    return data.accessToken
  } catch (error) {
    // Refresh token recusado (expirado, já usado, revogado): a sessão acabou.
    if (error instanceof AxiosError && error.response && error.response.status < 500) {
      tokenStorage.clear()
      return null
    }
    throw new ApiError({ status: null, title: 'Network Error', detail: String(error) })
  }
}

let inFlight: Promise<string | null> | null = null

/**
 * Renova o access token com o refresh token (uso único, rotacionado). Chamadas simultâneas
 * compartilham a mesma requisição, e o Web Lock evita que duas abas gastem o mesmo token
 * (o que o servidor trataria como roubo e revogaria a sessão).
 */
export function refreshSession(rejected?: string): Promise<string | null> {
  inFlight ??= (
    navigator.locks
      ? navigator.locks.request('code-connect.refresh', () => requestRefresh(rejected))
      : requestRefresh(rejected)
  ).finally(() => {
    inFlight = null
  })
  return inFlight
}

/** Encerra a sessão no servidor (revoga a família do refresh token). Falhas são ignoradas. */
export async function revokeSession(refreshToken: string): Promise<void> {
  await plainHttp.delete('/v1/tokens', { data: { refreshToken } }).catch(() => undefined)
}

http.interceptors.request.use(async (config) => {
  let token = tokenStorage.get()
  // Access token expirado, mas há sessão: renova antes de enviar.
  if (!token && tokenStorage.getRefreshToken()) {
    token = await refreshSession()
    if (!token) unauthorizedHandler?.()
  }
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!(error instanceof AxiosError)) throw error
    const { response } = error
    const config = error.config as RetryableConfig | undefined
    // O servidor recusou o access token (ex.: relógio defasado): renova e repete a requisição uma vez.
    if (
      response?.status === 401 &&
      config?.headers.has('Authorization') &&
      !config._retried &&
      tokenStorage.getRefreshToken()
    ) {
      config._retried = true
      const rejected = String(config.headers.get('Authorization')).replace('Bearer ', '')
      const token = await refreshSession(rejected)
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`)
        return http.request(config)
      }
    }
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
