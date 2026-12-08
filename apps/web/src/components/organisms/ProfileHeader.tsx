import type { ReactNode } from 'react'
import type { UserProfile } from '../../services/usersService.ts'
import { Avatar } from '../atoms/Avatar.tsx'
import { ProfileStats } from '../molecules/ProfileStats.tsx'

type ProfileHeaderProps = {
  profile: UserProfile
  /** Ação ao lado do @usuário: "Seguir" no perfil dos outros, "Editar perfil" no próprio. */
  action?: ReactNode
}

/** Foto, @usuário, nome, bio e contadores do perfil, seguidos de um divisor. */
export function ProfileHeader({ profile, action }: ProfileHeaderProps) {
  return (
    <header className="flex flex-col gap-10 p-4">
      <div className="flex flex-col items-center gap-6 md:flex-row">
        <Avatar name={profile.name} src={profile.avatarUrl} size="xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-8 self-stretch md:self-auto">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="text-2xl font-semibold break-all text-mid-gray">@{profile.name}</p>
            {action}
          </div>
          <div className="flex flex-col gap-4">
            <h1 className="text-2xl font-semibold break-words text-primary">{profile.name}</h1>
            {profile.bio && <p className="text-lg break-words whitespace-pre-line text-mid-gray">{profile.bio}</p>}
            <ProfileStats postCount={profile.postCount} followerCount={profile.followerCount} />
          </div>
        </div>
      </div>
      <hr className="border-t border-muted/60" />
    </header>
  )
}
