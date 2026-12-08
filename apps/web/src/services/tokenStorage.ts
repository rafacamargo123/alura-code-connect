const KEY = 'code-connect.auth'

type Stored = { token: string; expiresAt: number }

function read(storage: Storage): Stored | null {
  const raw = storage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Stored
    if (typeof parsed.token === 'string' && typeof parsed.expiresAt === 'number') return parsed
  } catch {
    // valor corrompido: tratado como ausente
  }
  storage.removeItem(KEY)
  return null
}

export const tokenStorage = {
  /** Retorna o token válido, ou null se ausente/expirado. */
  get(): string | null {
    const stored = read(localStorage) ?? read(sessionStorage)
    if (!stored) return null
    if (stored.expiresAt <= Date.now()) {
      this.clear()
      return null
    }
    return stored.token
  },

  /** `expiresIn` em segundos. `remember` persiste em localStorage; senão só na aba (sessionStorage). */
  set(token: string, expiresIn: number, remember: boolean): void {
    this.clear()
    const storage = remember ? localStorage : sessionStorage
    storage.setItem(KEY, JSON.stringify({ token, expiresAt: Date.now() + expiresIn * 1000 }))
  },

  clear(): void {
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
  },
}
