import { tokenStorage } from './tokenStorage.ts'

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('persists in localStorage when remember is true', () => {
    tokenStorage.set('abc', 900, true)
    expect(localStorage.length).toBe(1)
    expect(sessionStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('abc')
  })

  it('keeps the token only for the tab when remember is false', () => {
    tokenStorage.set('abc', 900, false)
    expect(sessionStorage.length).toBe(1)
    expect(localStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('abc')
  })

  it('treats an expired token as absent and clears it', () => {
    vi.useFakeTimers()
    tokenStorage.set('abc', 900, true)
    vi.advanceTimersByTime(901_000)
    expect(tokenStorage.get()).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('replaces a previous token and clears both storages', () => {
    tokenStorage.set('old', 900, true)
    tokenStorage.set('new', 900, false)
    expect(localStorage.length).toBe(0)
    expect(tokenStorage.get()).toBe('new')
    tokenStorage.clear()
    expect(tokenStorage.get()).toBeNull()
  })

  it('ignores corrupted values', () => {
    localStorage.setItem('code-connect.auth', '{not json')
    expect(tokenStorage.get()).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})
