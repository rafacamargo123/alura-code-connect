import { createContext, useContext } from 'react'
import type { LoginInput, RegisterInput, User } from '../services/authService.ts'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export type AuthContextValue = {
  user: User | null
  status: AuthStatus
  login: (input: LoginInput & { remember: boolean }) => Promise<void>
  register: (input: RegisterInput & { remember: boolean }) => Promise<void>
  logout: () => void
  /** Substitui o usuário em memória depois de editar o perfil, sem recarregar a sessão. */
  updateUser: (user: User) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within an AuthProvider')
  return value
}
