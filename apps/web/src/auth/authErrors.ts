import { ApiError } from '../services/http.ts'

type Context = 'login' | 'register'

/** Traduz erros da API em mensagens para o usuário. */
export function getAuthErrorMessage(error: unknown, context: Context): string {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return 'Não foi possível conectar ao servidor.'
    if (error.status === 401) return 'Email ou senha inválidos.'
    if (error.status === 409) return 'Este email já está cadastrado.'
    if (error.status === 422) {
      return error.errors.length > 0 ? error.errors.join(' ') : 'Verifique os dados informados.'
    }
    if (error.status === 429) return 'Muitas tentativas. Tente novamente em instantes.'
  }
  return context === 'login'
    ? 'Não foi possível entrar. Tente novamente.'
    : 'Não foi possível cadastrar. Tente novamente.'
}
