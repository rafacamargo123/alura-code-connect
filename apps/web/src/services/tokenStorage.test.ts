import { tokenStorage, type Tokens } from './tokenStorage.ts'

const tokens = (accessToken: string, refreshToken = 'refresh'): Tokens => ({
  accessToken,
  refreshToken,
  expiresIn: 900,
})

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('persists in localStorage when remember is true', () => {
    tokenStorage.set(tokens('abc'), true)
    expect(localStorage.length).toBe(1)
    expect(sessionStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('abc')
  })

  it('keeps the token only for the tab when remember is false', () => {
    tokenStorage.set(tokens('abc'), false)
    expect(sessionStorage.length).toBe(1)
    expect(localStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('abc')
  })

  it('treats an expired access token as absent but keeps the refresh token', () => {
    vi.useFakeTimers()
    tokenStorage.set(tokens('abc', 'r1'), true)
    vi.advanceTimersByTime(901_000)
    expect(tokenStorage.get()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBe('r1')
  })

  it('update() rotates the tokens in the storage where the session lives', () => {
    tokenStorage.set(tokens('a1', 'r1'), false)
    tokenStorage.update(tokens('a2', 'r2'))
    expect(localStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('a2')
    expect(tokenStorage.getRefreshToken()).toBe('r2')
  })

  it('update() does not bring back a session that was ended', () => {
    expect(tokenStorage.update(tokens('a2', 'r2'))).toBe(false)
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    expect(tokenStorage.getRefreshToken()).toBeNull()
  })

  it('replaces a previous token and clears both storages', () => {
    tokenStorage.set(tokens('old'), true)
    tokenStorage.set(tokens('new'), false)
    expect(localStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('new')
    tokenStorage.clear()
    expect(tokenStorage.get()).toBeNull()
  })

  it('ignores corrupted values', () => {
    localStorage.setItem('code-connect.auth', '{not json')
    expect(tokenStorage.get()).toBeNull()
    expect(tokenStorage.getRefreshToken()).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})
