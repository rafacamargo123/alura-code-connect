import { useMemo } from 'react'
import { useAuth } from '../../auth/AuthContext.ts'
import { useFeedQuery } from '../../hooks/useFeedQuery.ts'
import { useFetch } from '../../hooks/useFetch.ts'
import { listPosts, listTags, type Tag } from '../../services/postsService.ts'
import { FeedTabs } from '../molecules/FeedTabs.tsx'
import { tabId } from '../molecules/tabId.ts'
import { Pagination } from '../molecules/Pagination.tsx'
import { SearchBox } from '../molecules/SearchBox.tsx'
import { TagFilterBar } from '../molecules/TagFilterBar.tsx'
import { PostGrid } from '../organisms/PostGrid.tsx'

const POSTS_PANEL = 'feed-posts'

/** Feed de posts: busca full text (no backend), filtro por tags, abas e paginação. Público. */
export function FeedPage() {
  const { status } = useAuth()
  const feed = useFeedQuery()
  const { query } = feed
  // Ao sair da conta o feed é recarregado para limpar os "curtidos por mim".
  const anonymous = status === 'anonymous'
  const sort = query.sort ?? 'recent'

  const posts = useFetch(
    (signal) => listPosts(query, signal),
    [query.q, query.tags?.join(','), query.sort, query.page, anonymous],
  )
  const suggestions = useFetch((signal) => listTags(5, signal).catch(() => [] as Tag[]), [])

  // Nome de exibição dos filtros ativos (a URL guarda só o slug).
  const knownTags = useMemo(() => {
    const byslug = new Map<string, Tag>()
    for (const tag of suggestions.data ?? []) byslug.set(tag.slug, tag)
    for (const post of posts.data?.data ?? []) for (const tag of post.tags) byslug.set(tag.slug, tag)
    return byslug
  }, [suggestions.data, posts.data])
  const active = (query.tags ?? []).map((slug) => knownTags.get(slug) ?? { slug, name: slug })

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-4">
        <SearchBox value={feed.searchText} onChange={feed.setSearchText} />
        <TagFilterBar
          active={active}
          suggestions={suggestions.data ?? []}
          onToggle={feed.toggleTag}
          onClear={feed.clearFilters}
          canClear={feed.searchText !== '' || active.length > 0}
        />
      </div>
      <div className="flex flex-col gap-8">
        <FeedTabs value={sort} onChange={feed.setSort} panelId={POSTS_PANEL} />
        <div role="tabpanel" id={POSTS_PANEL} aria-labelledby={tabId(POSTS_PANEL, sort)} className="flex flex-col gap-8">
          <PostGrid
            posts={posts.data?.data}
            loading={posts.loading}
            error={Boolean(posts.error)}
            onRetry={posts.reload}
            onTagClick={feed.addTag}
          />
          {posts.data && <Pagination page={posts.data.meta.page} totalPages={posts.data.meta.totalPages} onChange={feed.setPage} />}
        </div>
      </div>
    </div>
  )
}
