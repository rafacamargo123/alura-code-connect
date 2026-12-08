import type { AxiosAdapter, AxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'
import { ApiError, http, plainHttp, revokeSession, setUnauthorizedHandler } from './http.ts'
import { tokenStorage } from './tokenStorage.ts'

const originalAdapter = http.defaults.adapter
const originalPlainAdapter = plainHttp.defaults.adapter

const ok = (config: AxiosRequestConfig, data: unknown = {}) =>
  Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config } as never)

function rejectWith(config: AxiosRequestConfig, status: number) {
  const response = { data: { title: 'Unauthorized', status }, status, statusText: '', headers: {}, config }
  return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config as never, null, response as never))
}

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
    plainHttp.defaults.adapter = originalPlainAdapter
    setUnauthorizedHandler(null)
  })

  it('sends the Bearer token when there is one', async () => {
    let captured: AxiosRequestConfig | undefined
    http.defaults.adapter = (config) => {
      captured = config
      return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
    }
    tokenStorage.set({ accessToken: 'jwt-token', refreshToken: 'r', expiresIn: 900 }, false)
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
    tokenStorage.set({ accessToken: 'expired', refreshToken: 'r', expiresIn: 900 }, true)
    respondWith(401, { title: 'Unauthorized', status: 401 })
    plainHttp.defaults.adapter = (config) => rejectWith(config, 401)
    await expect(http.get('/v1/users/me')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStorage.get()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBeNull()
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

  describe('refresh tokens', () => {
    it('refreshes an expired access token before sending the request', async () => {
      tokenStorage.set({ accessToken: 'old', refreshToken: 'r1', expiresIn: -1 }, true)
      const refresh = vi.fn((config: AxiosRequestConfig) =>
        ok(config, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900 }),
      )
      plainHttp.defaults.adapter = refresh
      let captured: AxiosRequestConfig | undefined
      http.defaults.adapter = (config) => {
        captured = config
        return ok(config)
      }

      await Promise.all([http.get('/v1/users/me'), http.get('/v1/posts')])

      expect(refresh).toHaveBeenCalledOnce()
      expect(refresh.mock.calls[0]![0].url).toBe('/v1/token-refreshes')
      expect(JSON.parse(String(refresh.mock.calls[0]![0].data))).toEqual({ refreshToken: 'r1' })
      expect(String(captured?.headers?.Authorization)).toBe('Bearer new')
      expect(tokenStorage.getRefreshToken()).toBe('r2')
    })

    it('refreshes and retries once when the server answers 401', async () => {
      tokenStorage.set({ accessToken: 'rejected', refreshToken: 'r1', expiresIn: 900 }, true)
      plainHttp.defaults.adapter = (config) =>
        ok(config, { accessToken: 'fresh', refreshToken: 'r2', expiresIn: 900 })
      const seen: string[] = []
      http.defaults.adapter = (config) => {
        const auth = String(config.headers?.Authorization)
        seen.push(auth)
        return auth === 'Bearer fresh' ? ok(config, { ok: true }) : rejectWith(config, 401)
      }

      const { data } = await http.get('/v1/users/me')

      expect(data).toEqual({ ok: true })
      expect(seen).toEqual(['Bearer rejected', 'Bearer fresh'])
    })

    it('notifies when the refresh works but the retried request is still refused (401)', async () => {
      const onUnauthorized = vi.fn()
      setUnauthorizedHandler(onUnauthorized)
      tokenStorage.set({ accessToken: 'rejected', refreshToken: 'r1', expiresIn: 900 }, true)
      plainHttp.defaults.adapter = (config) =>
        ok(config, { accessToken: 'fresh', refreshToken: 'r2', expiresIn: 900 })
      respondWith(401, { title: 'Unauthorized', status: 401 })

      await expect(http.get('/v1/users/me')).rejects.toMatchObject({ status: 401 })

      expect(onUnauthorized).toHaveBeenCalledOnce()
      expect(tokenStorage.getRefreshToken()).toBeNull()
    })

    it('notifies only once when the refresh is refused after a server 401', async () => {
      const onUnauthorized = vi.fn()
      setUnauthorizedHandler(onUnauthorized)
      tokenStorage.set({ accessToken: 'rejected', refreshToken: 'r1', expiresIn: 900 }, true)
      plainHttp.defaults.adapter = (config) => rejectWith(config, 401)
      respondWith(401, { title: 'Unauthorized', status: 401 })

      await expect(http.get('/v1/users/me')).rejects.toMatchObject({ status: 401 })

      expect(onUnauthorized).toHaveBeenCalledOnce()
    })

    it('keeps the session when the refresh fails for network reasons', async () => {
      const onUnauthorized = vi.fn()
      setUnauthorizedHandler(onUnauthorized)
      tokenStorage.set({ accessToken: 'rejected', refreshToken: 'r1', expiresIn: 900 }, true)
      plainHttp.defaults.adapter = (config) =>
        Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config as never))
      respondWith(401, { title: 'Unauthorized', status: 401 })

      await expect(http.get('/v1/users/me')).rejects.toMatchObject({ status: null })
      expect(tokenStorage.getRefreshToken()).toBe('r1')
      expect(onUnauthorized).not.toHaveBeenCalled()
    })

    it('keeps the session when the refresh is throttled (429)', async () => {
      const onUnauthorized = vi.fn()
      setUnauthorizedHandler(onUnauthorized)
      tokenStorage.set({ accessToken: 'old', refreshToken: 'r1', expiresIn: -1 }, true)
      plainHttp.defaults.adapter = (config) => rejectWith(config, 429)
      http.defaults.adapter = (config) => ok(config)

      await expect(http.get('/v1/users/me')).rejects.toMatchObject({ status: 429 })
      expect(tokenStorage.getRefreshToken()).toBe('r1')
      expect(onUnauthorized).not.toHaveBeenCalled()
    })

    it('rejects parallel requests and notifies once when the refresh token is refused', async () => {
      const onUnauthorized = vi.fn()
      setUnauthorizedHandler(onUnauthorized)
      tokenStorage.set({ accessToken: 'old', refreshToken: 'r1', expiresIn: -1 }, true)
      plainHttp.defaults.adapter = (config) => rejectWith(config, 401)
      const send = vi.fn((config: AxiosRequestConfig) => ok(config))
      http.defaults.adapter = send

      const results = await Promise.allSettled([http.get('/v1/users/me'), http.get('/v1/posts')])

      expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
      expect(send).not.toHaveBeenCalled()
      expect(onUnauthorized).toHaveBeenCalledOnce()
      expect(tokenStorage.getRefreshToken()).toBeNull()
    })

    it('does not recreate a session ended while the refresh was in flight', async () => {
      tokenStorage.set({ accessToken: 'old', refreshToken: 'r1', expiresIn: -1 }, false)
      plainHttp.defaults.adapter = (config) => {
        tokenStorage.clear()
        return ok(config, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900 })
      }
      http.defaults.adapter = (config) => ok(config)

      await expect(http.get('/v1/users/me')).rejects.toMatchObject({ status: 401 })
      expect(tokenStorage.getRefreshToken()).toBeNull()
    })
  })

  it('revokeSession posts the refresh token to /v1/token-revocations', async () => {
    const adapter = vi.fn((config: AxiosRequestConfig) => ok(config))
    plainHttp.defaults.adapter = adapter

    await revokeSession('r1')

    const config = adapter.mock.calls[0]![0]
    expect(config.method).toBe('post')
    expect(config.url).toBe('/v1/token-revocations')
    expect(JSON.parse(String(config.data))).toEqual({ refreshToken: 'r1' })
  })
})
