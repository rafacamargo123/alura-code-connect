import { http } from './http.ts'

export type Tag = { name: string; slug: string }

export type PostAuthor = { id: string; name: string; avatarUrl: string | null }

export type PostSummary = {
  id: string
  title: string
  description: string
  thumbnailUrl: string | null
  tags: Tag[]
  author: PostAuthor
  likeCount: number
  commentCount: number
  shareCount: number
  likedByMe: boolean
  createdAt: string
}

export type PostDetail = PostSummary & { code: string | null }

export type PageMeta = { page: number; limit: number; total: number; totalPages: number }
export type Page<T> = { data: T[]; meta: PageMeta }

export type FeedSort = 'recent' | 'popular'

/** `likes`: só posts com curtidas; `shares`: só posts compartilhados. */
export type PostInteraction = 'likes' | 'shares'

export type FeedQuery = {
  q?: string
  /** Slugs; o post precisa ter todas. */
  tags?: string[]
  sort?: FeedSort
  page?: number
  /** Só posts deste autor (id). */
  author?: string
  has?: PostInteraction
}

export type Reply = { id: string; body: string; createdAt: string; author: PostAuthor }
export type Comment = Reply & { replies: Reply[] }

export type NewPost = {
  title: string
  description: string
  code?: string
  tags: string[]
  thumbnailKey?: string
}

export const FEED_PAGE_SIZE = 12

export async function listPosts(query: FeedQuery, signal?: AbortSignal): Promise<Page<PostSummary>> {
  const { data } = await http.get<Page<PostSummary>>('/v1/posts', {
    params: {
      q: query.q || undefined,
      tags: query.tags?.length ? query.tags.join(',') : undefined,
      sort: query.sort,
      page: query.page,
      author: query.author,
      has: query.has,
      limit: FEED_PAGE_SIZE,
    },
    signal,
  })
  return data
}

export async function getPost(id: string, signal?: AbortSignal): Promise<PostDetail> {
  const { data } = await http.get<PostDetail>(`/v1/posts/${id}`, { signal })
  return data
}

export async function createPost(input: NewPost): Promise<PostDetail> {
  const { data } = await http.post<PostDetail>('/v1/posts', input)
  return data
}

export async function likePost(id: string): Promise<void> {
  await http.put(`/v1/posts/${id}/like`)
}

export async function unlikePost(id: string): Promise<void> {
  await http.delete(`/v1/posts/${id}/like`)
}

export async function sharePost(id: string): Promise<void> {
  await http.post(`/v1/posts/${id}/shares`)
}

export async function listComments(postId: string, page: number, signal?: AbortSignal): Promise<Page<Comment>> {
  const { data } = await http.get<Page<Comment>>(`/v1/posts/${postId}/comments`, { params: { page }, signal })
  return data
}

export async function createComment(postId: string, input: { body: string; parentId?: string }): Promise<Comment> {
  const { data } = await http.post<Comment>(`/v1/posts/${postId}/comments`, input)
  return data
}

export async function listTags(limit = 5, signal?: AbortSignal): Promise<Tag[]> {
  const { data } = await http.get<{ data: Tag[] }>('/v1/tags', { params: { limit }, signal })
  return data.data
}

export async function uploadImage(file: File): Promise<{ key: string; url: string }> {
  const body = new FormData()
  body.append('file', file)
  const { data } = await http.post<{ key: string; url: string }>('/v1/images', body)
  return data
}
