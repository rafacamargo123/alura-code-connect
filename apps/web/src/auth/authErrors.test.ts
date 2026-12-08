import { ApiError } from '../services/http.ts'
import { getAuthErrorMessage } from './authErrors.ts'

describe('getAuthErrorMessage', () => {
  it('maps API statuses to messages', () => {
    expect(getAuthErrorMessage(new ApiError({ status: 401, title: 'Unauthorized' }), 'login')).toBe(
      'Email ou senha inválidos.',
    )
    expect(getAuthErrorMessage(new ApiError({ status: 409, title: 'Conflict' }), 'register')).toBe(
      'Este email já está cadastrado.',
    )
    expect(
      getAuthErrorMessage(new ApiError({ status: 422, title: 'x', errors: ['a', 'b'] }), 'register'),
    ).toBe('a b')
    expect(getAuthErrorMessage(new ApiError({ status: 422, title: 'x' }), 'register')).toBe(
      'Verifique os dados informados.',
    )
  })

  it('handles network and unknown errors', () => {
    expect(getAuthErrorMessage(new ApiError({ status: null, title: 'Network Error' }), 'login')).toBe(
      'Não foi possível conectar ao servidor.',
    )
    expect(getAuthErrorMessage(new Error('boom'), 'login')).toBe('Não foi possível entrar. Tente novamente.')
    expect(getAuthErrorMessage(new Error('boom'), 'register')).toBe(
      'Não foi possível cadastrar. Tente novamente.',
    )
  })
})
