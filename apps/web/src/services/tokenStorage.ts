const KEY = 'code-connect.auth'

type Stored = { token: string; refreshToken: string; expiresAt: number }

export type Tokens = {
  accessToken: string
  refreshToken: string
  /** Validade do access token em segundos. */
  expiresIn: number
}

function read(storage: Storage): Stored | null {
  const raw = storage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Stored
    if (
      typeof parsed.token === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      typeof parsed.expiresAt === 'number'
    ) {
      return parsed
    }
  } catch {
    // valor corrompido: tratado como ausente
  }
  storage.removeItem(KEY)
  return null
}

function toStored({ accessToken, refreshToken, expiresIn }: Tokens): Stored {
  return { token: accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000 }
}

export const tokenStorage = {
  /** Retorna o access token válido, ou null se ausente/expirado (a sessão pode ser renovada com o refresh token). */
  get(): string | null {
    const stored = read(localStorage) ?? read(sessionStorage)
    if (!stored || stored.expiresAt <= Date.now()) return null
    return stored.token
  },

  /** Refresh token da sessão, ou null se não há sessão. */
  getRefreshToken(): string | null {
    return (read(localStorage) ?? read(sessionStorage))?.refreshToken ?? null
  },

  /** `remember` persiste em localStorage; senão só na aba (sessionStorage). */
  set(tokens: Tokens, remember: boolean): void {
    this.clear()
    const storage = remember ? localStorage : sessionStorage
    storage.setItem(KEY, JSON.stringify(toStored(tokens)))
  },

  /**
   * Troca os tokens (rotação do refresh) onde a sessão ainda existe. Sem sessão (ex.: logout durante o
   * refresh), não grava nada e retorna false, para não ressuscitar uma sessão encerrada.
   */
  update(tokens: Tokens): boolean {
    const storage = read(localStorage) ? localStorage : read(sessionStorage) ? sessionStorage : null
    if (!storage) return false
    storage.setItem(KEY, JSON.stringify(toStored(tokens)))
    return true
  },

  clear(): void {
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
  },
}
