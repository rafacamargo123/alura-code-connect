import { http } from './http.ts'
import type { User } from './authService.ts'

/** Perfil público de um usuário (sem e-mail). */
export type UserProfile = {
  id: string
  name: string
  bio: string | null
  avatarUrl: string | null
  createdAt: string
  postCount: number
  /** Quem segue o usuário: as "conexões" do design. */
  followerCount: number
  followedByMe: boolean
}

export async function getUserProfile(id: string, signal?: AbortSignal): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>(`/v1/users/${id}`, { signal })
  return data
}

export async function followUser(id: string): Promise<void> {
  await http.put(`/v1/users/me/following/${id}`)
}

export async function unfollowUser(id: string): Promise<void> {
  await http.delete(`/v1/users/me/following/${id}`)
}

export async function updateMyProfile(input: { bio: string | null }): Promise<User> {
  const { data } = await http.patch<User>('/v1/users/me', input)
  return data
}

export async function uploadAvatar(file: File): Promise<User> {
  const body = new FormData()
  body.append('file', file)
  const { data } = await http.put<User>('/v1/users/me/avatar', body)
  return data
}

export async function removeAvatar(): Promise<void> {
  await http.delete('/v1/users/me/avatar')
}
