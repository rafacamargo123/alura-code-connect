import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Thumbnails de exemplo (as mesmas usadas pelo seed da API). */
const assets = resolve(process.cwd(), '../api/src/database/seed-assets')
const FILES_ORIGIN = 'http://files.test'

const tagList = [
  { name: 'React', slug: 'react' },
  { name: 'Front-end', slug: 'front-end' },
  { name: 'Acessibilidade', slug: 'acessibilidade' },
]

const author = { id: 'u1', name: 'julio', avatarUrl: null }

const profile = {
  ...author,
  bio: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  createdAt: '2026-01-01T00:00:00Z',
  postCount: 3,
  followerCount: 25,
  followedByMe: false,
}

const posts = Array.from({ length: 6 }, (_, i) => ({
  id: `00000000-0000-4000-8000-00000000000${i + 1}`,
  title: 'Titulo do post em duas linhas',
  description:
    'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint.',
  // O último post não tem imagem, para exibir o placeholder.
  thumbnailUrl: i === 5 ? null : `${FILES_ORIGIN}/thumb-${i + 1}.png`,
  tags: tagList.slice(0, 3),
  author,
  likeCount: 12,
  commentCount: 12,
  shareCount: 12,
  likedByMe: false,
  createdAt: '2026-01-01T00:00:00Z',
}))

const code = `const pluckDeep = key => obj => key.split('.').reduce((accum, key) => accum[key], obj)

const compose = (...fns) => res => fns.reduce((accum, next) => next(accum), res)

const unfold = (f, seed) => {
  const go = (f, seed, acc) => {
    const res = f(seed)
    return res ? go(f, res[1], acc.concat([res[0]])) : acc
  }
  return go(f, seed, [])
}`

const reply = (id: string, name: string, body: string) => ({
  id,
  body,
  createdAt: '2026-01-02T00:00:00Z',
  author: { id: `u-${name}`, name, avatarUrl: null },
})

const comments = [
  { ...reply('c1', 'marcia', 'Achei muito bom seu código, @julio, parabéns!'), replies: [] },
  {
    ...reply('c2', 'gabriel_luz', 'Quanto tempo você levou para finalizar esse projeto?'),
    replies: [reply('r1', 'julio', 'Até que foi rápido, uns 3 dias!')],
  },
]

const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

/** Simula a API (`/v1/*`) e o S3 (thumbnails) no navegador, sem backend nem banco. */
export async function mockApi(page: Page) {
  await page.route(`${FILES_ORIGIN}/**`, (route) => {
    const file = new URL(route.request().url()).pathname.replace('/', '')
    return route.fulfill({ status: 200, contentType: 'image/png', body: readFileSync(resolve(assets, file)) })
  })

  await page.route('**/v1/**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/v1/posts') {
      return route.fulfill(json({ data: posts, meta: { page: 1, limit: 12, total: posts.length, totalPages: 1 } }))
    }
    if (pathname === `/v1/users/${author.id}`) return route.fulfill(json(profile))
    if (pathname === '/v1/tags') return route.fulfill(json({ data: tagList }))
    if (pathname.endsWith('/comments')) {
      return route.fulfill(json({ data: comments, meta: { page: 1, limit: 20, total: 2, totalPages: 1 } }))
    }
    const detail = pathname.match(/^\/v1\/posts\/([\w-]+)$/)
    if (detail) {
      const found = posts.find((p) => p.id === detail[1])
      return found
        ? route.fulfill(json({ ...found, title: 'Titulo do post', code }))
        : route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{"title":"Not Found","status":404}' })
    }
    return route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{"title":"Unauthorized","status":401}' })
  })
}

export const profilePath = `/perfil/${author.id}`
export const firstPostPath = `/posts/${posts[0]!.id}`
