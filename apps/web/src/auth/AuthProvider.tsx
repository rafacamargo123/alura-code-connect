import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authService from '../services/authService.ts'
import type { User } from '../services/authService.ts'
import { setUnauthorizedHandler } from '../services/http.ts'
import { tokenStorage } from '../services/tokenStorage.ts'
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStorage.get() ? 'loading' : 'anonymous'))

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setStatus('anonymous')
  }, [])

  // Restaura a sessão a partir do token salvo.
  useEffect(() => {
    if (status !== 'loading') return
    let cancelled = false
    authService
      .getCurrentUser()
      .then((current) => {
        if (cancelled) return
        setUser(current)
        setStatus('authenticated')
      })
      .catch(() => {
        if (cancelled) return
        tokenStorage.clear()
        setStatus('anonymous')
      })
    return () => {
      cancelled = true
    }
  }, [status])

  // 401 em requisição autenticada (JWT expirou, sem refresh): volta para anônimo.
  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback<AuthContextValue['login']>(async ({ remember, ...credentials }) => {
    const { accessToken, expiresIn } = await authService.login(credentials)
    tokenStorage.set(accessToken, expiresIn, remember)
    try {
      setUser(await authService.getCurrentUser())
    } catch (error) {
      tokenStorage.clear()
      throw error
    }
    setStatus('authenticated')
  }, [])

  const register = useCallback<AuthContextValue['register']>(
    async ({ name, email, password, remember }) => {
      await authService.register({ name, email, password })
      await login({ email, password, remember })
    },
    [login],
  )

  const value = useMemo(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
