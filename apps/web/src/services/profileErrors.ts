import { ApiError } from './http.ts'

/** Mensagem em português para uma falha ao editar o perfil. */
export function getProfileErrorMessage(error: unknown, action: 'avatar' | 'save'): string {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return 'Não foi possível conectar ao servidor. Verifique sua conexão.'
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente.'
    if (error.status === 422) {
      return action === 'avatar'
        ? 'Envie uma imagem PNG, JPEG ou WebP de até 5 MB.'
        : 'A bio pode ter no máximo 500 caracteres.'
    }
    if (error.status === 429) return 'Muitas tentativas. Aguarde um instante.'
  }
  return action === 'avatar' ? 'Não foi possível atualizar a foto.' : 'Não foi possível salvar o perfil.'
}
