import { ApiError } from './http.ts'

/** Mensagem em português para uma falha ao enviar imagem ou publicar um post. */
export function getPostErrorMessage(error: unknown, action: 'upload' | 'create'): string {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return 'Não foi possível conectar ao servidor. Verifique sua conexão.'
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente.'
    if (error.status === 422) {
      return action === 'upload'
        ? 'Envie uma imagem PNG, JPEG ou WebP de até 5 MB.'
        : 'Verifique os campos: nome e descrição são obrigatórios e há limite de tags.'
    }
    if (error.status === 429) return 'Muitas tentativas. Aguarde um instante.'
  }
  return action === 'upload' ? 'Não foi possível enviar a imagem.' : 'Não foi possível publicar o post.'
}
