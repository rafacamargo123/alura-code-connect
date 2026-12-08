import type { AxiosAdapter, AxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'
import { ApiError, http, setUnauthorizedHandler } from './http.ts'
import { tokenStorage } from './tokenStorage.ts'

const originalAdapter = http.defaults.adapter

function respondWith(status: number, data: unknown) {
  const adapter: AxiosAdapter = (config) => {
    const response = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      return Promise.reject(
        new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response as never),
      )
    }
    return Promise.resolve(response as never)
  }
  http.defaults.adapter = adapter
}

describe('http', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    setUnauthorizedHandler(null)
  })

  it('sends the Bearer token when there is one', async () => {
    let captured: AxiosRequestConfig | undefined
    http.defaults.adapter = (config) => {
      captured = config
      return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
    }
    tokenStorage.set('jwt-token', 900, false)
    await http.get('/v1/users/me')
    expect(String(captured?.headers?.Authorization)).toBe('Bearer jwt-token')
  })

  it('does not send Authorization without a token', async () => {
    let captured: AxiosRequestConfig | undefined
    http.defaults.adapter = (config) => {
      captured = config
      return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
    }
    await http.get('/v1/users/me')
    expect(captured?.headers?.Authorization).toBeUndefined()
  })

  it('converts problem+json responses into ApiError', async () => {
    respondWith(422, { title: 'Unprocessable Entity', status: 422, detail: 'Validation failed', errors: ['email: invalid'] })
    const error = await http.post('/v1/users', {}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      title: 'Unprocessable Entity',
      detail: 'Validation failed',
      errors: ['email: invalid'],
    })
  })

  it('clears the token and notifies on 401 for authenticated requests', async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    tokenStorage.set('expired', 900, true)
    respondWith(401, { title: 'Unauthorized', status: 401 })
    await expect(http.get('/v1/users/me')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStorage.get()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('does not treat a 401 without a token (bad login) as an expired session', async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    respondWith(401, { title: 'Unauthorized', status: 401, detail: 'Invalid email or password' })
    await expect(http.post('/v1/tokens', {})).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('flags network errors', async () => {
    http.defaults.adapter = (config) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config))
    const error = await http.get('/v1/users/me').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isNetworkError).toBe(true)
  })
})
