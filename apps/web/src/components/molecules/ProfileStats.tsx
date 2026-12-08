type ProfileStatsProps = {
  postCount: number
  /** Seguidores, exibidos como "conexões". */
  followerCount: number
}

/** "3 Projetos · 25 Conexões" do cabeçalho do perfil. */
export function ProfileStats({ postCount, followerCount }: ProfileStatsProps) {
  return (
    <ul className="flex gap-6 text-lg text-mid-gray">
      <li>
        <span className="font-semibold">{postCount}</span> {postCount === 1 ? 'Projeto' : 'Projetos'}
      </li>
      <li>
        <span className="font-semibold">{followerCount}</span> {followerCount === 1 ? 'Conexão' : 'Conexões'}
      </li>
    </ul>
  )
}
