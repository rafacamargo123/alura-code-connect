import { Link, useParams, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext.ts'
import { useFetch } from '../../hooks/useFetch.ts'
import { ApiError } from '../../services/http.ts'
import { listPosts, type PostInteraction } from '../../services/postsService.ts'
import { getUserProfile } from '../../services/usersService.ts'
import { buttonClasses } from '../atoms/buttonClasses.ts'
import { Pagination } from '../molecules/Pagination.tsx'
import { tabId } from '../molecules/tabId.ts'
import { Tabs } from '../molecules/Tabs.tsx'
import { FollowButton } from '../organisms/FollowButton.tsx'
import { PostGrid } from '../organisms/PostGrid.tsx'
import { ProfileHeader } from '../organisms/ProfileHeader.tsx'

const POSTS_PANEL = 'profile-posts'

type ProfileTab = 'projetos' | 'aprovados' | 'compartilhados'

const interactionByTab: Record<ProfileTab, PostInteraction | undefined> = {
  projetos: undefined,
  aprovados: 'likes',
  compartilhados: 'shares',
}

const isTab = (value: string | null): value is ProfileTab => value !== null && value in interactionByTab

/**
 * Perfil de um usuário, usado para o próprio (`/perfil`) e para os dos outros (`/perfil/:id`).
 * "Seguir" só aparece no perfil de outra pessoa; no próprio há "Editar perfil". A aba e a página
 * ficam na URL. Público: visitantes só não podem seguir.
 */
export function ProfilePage() {
  const { id: paramId } = useParams()
  const { user, status } = useAuth()
  const [params, setParams] = useSearchParams()
  const id = paramId ?? user?.id ?? ''
  const isOwn = user !== null && user.id === id
  // Ao entrar ou sair da conta, recarrega para atualizar "seguindo" e "curtido por mim".
  const anonymous = status === 'anonymous'

  const tabParam = params.get('aba')
  const tab: ProfileTab = isTab(tabParam) ? tabParam : 'projetos'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const has = interactionByTab[tab]

  const profile = useFetch((signal) => getUserProfile(id, signal), [id, anonymous])
  const posts = useFetch((signal) => listPosts({ author: id, has, page }, signal), [id, has, page, anonymous])

  function changeTab(next: ProfileTab) {
    setParams((current) => {
      const updated = new URLSearchParams(current)
      if (next === 'projetos') updated.delete('aba')
      else updated.set('aba', next)
      updated.delete('page')
      return updated
    })
  }

  function changePage(next: number) {
    setParams((current) => {
      const updated = new URLSearchParams(current)
      if (next > 1) updated.set('page', String(next))
      else updated.delete('page')
      return updated
    })
  }

  function changeFollowing(following: boolean) {
    profile.setData(
      (current) => current && { ...current, followedByMe: following, followerCount: current.followerCount + (following ? 1 : -1) },
    )
  }

  if (profile.error && !profile.data) {
    const notFound = profile.error instanceof ApiError && (profile.error.status === 404 || profile.error.status === 422)
    return (
      <p role={notFound ? 'status' : 'alert'} className="text-center text-lg text-text">
        {notFound ? 'Usuário não encontrado.' : 'Não foi possível carregar o perfil.'}
      </p>
    )
  }
  if (!profile.data) {
    return (
      <p role="status" className="text-center text-lg text-muted">
        Carregando perfil...
      </p>
    )
  }

  const action = isOwn ? (
    <Link to="/perfil/editar" className={buttonClasses({ variant: 'neutral', size: 'compact', fullWidth: false })}>
      Editar perfil
    </Link>
  ) : (
    <FollowButton userId={profile.data.id} following={profile.data.followedByMe} onChange={changeFollowing} />
  )

  return (
    <div className="flex flex-col gap-10">
      <ProfileHeader profile={profile.data} action={action} />
      <div className="flex flex-col gap-8">
        <Tabs
          label="Projetos do perfil"
          options={[
            { value: 'projetos', label: isOwn ? 'Meus projetos' : 'Projetos' },
            { value: 'aprovados', label: 'Aprovados' },
            { value: 'compartilhados', label: 'Compartilhados' },
          ]}
          value={tab}
          onChange={changeTab}
          panelId={POSTS_PANEL}
        />
        <div role="tabpanel" id={POSTS_PANEL} aria-labelledby={tabId(POSTS_PANEL, tab)} className="flex flex-col gap-8">
          <PostGrid posts={posts.data?.data} loading={posts.loading} error={Boolean(posts.error)} onRetry={posts.reload} />
          {posts.data && <Pagination page={posts.data.meta.page} totalPages={posts.data.meta.totalPages} onChange={changePage} />}
        </div>
      </div>
    </div>
  )
}
