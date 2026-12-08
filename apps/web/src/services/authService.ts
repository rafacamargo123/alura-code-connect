import { http } from './http.ts'

export type User = {
  id: string
  name: string
  email: string
  bio: string | null
  avatarUrl: string | null
  createdAt: string
}

export type TokenResponse = {
  accessToken: string
  /** Opaco e de uso único; renova a sessão em `POST /v1/token-refreshes`. */
  refreshToken: string
  /** Validade em segundos. */
  expiresIn: number
}

export type LoginInput = { email: string; password: string }
export type RegisterInput = { name: string; email: string; password: string }

export async function register(input: RegisterInput): Promise<User> {
  const { data } = await http.post<User>('/v1/users', input)
  return data
}

export async function login(input: LoginInput): Promise<TokenResponse> {
  const { data } = await http.post<TokenResponse>('/v1/tokens', input)
  return data
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await http.get<User>('/v1/users/me')
  return data
}
