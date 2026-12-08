import { getPostErrorMessage } from './postErrors.ts'
import { ApiError } from './http.ts'

const api = (status: number | null) => new ApiError({ status, title: 'x' })

describe('getPostErrorMessage', () => {
  it('explains validation failures differently for uploads and posts', () => {
    expect(getPostErrorMessage(api(422), 'upload')).toMatch(/PNG, JPEG ou WebP/)
    expect(getPostErrorMessage(api(422), 'create')).toMatch(/obrigatórios/)
  })

  it('covers network, session and rate-limit errors', () => {
    expect(getPostErrorMessage(api(null), 'create')).toMatch(/conectar/)
    expect(getPostErrorMessage(api(401), 'create')).toMatch(/sessão expirou/)
    expect(getPostErrorMessage(api(429), 'create')).toMatch(/Muitas tentativas/)
  })

  it('falls back to a generic message', () => {
    expect(getPostErrorMessage(new Error('boom'), 'upload')).toBe('Não foi possível enviar a imagem.')
    expect(getPostErrorMessage(api(500), 'create')).toBe('Não foi possível publicar o post.')
  })
})
