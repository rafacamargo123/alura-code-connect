import { Divider } from '../atoms/Divider.tsx'
import { SocialLoginButton } from '../molecules/SocialLoginButton.tsx'

export type SocialProvider = {
  id: string
  name: string
  imageSrc: string
}

const defaultProviders: SocialProvider[] = [
  { id: 'github', name: 'Github', imageSrc: '/github.png' },
  { id: 'gmail', name: 'Gmail', imageSrc: '/gmail.png' },
]

type SocialLoginProps = {
  providers?: SocialProvider[]
  onSelect?: (providerId: string) => void
}

export function SocialLogin({ providers = defaultProviders, onSelect }: SocialLoginProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Divider className="w-full">ou entre com outras contas</Divider>
      <div className="flex gap-6">
        {providers.map((provider) => (
          <SocialLoginButton
            key={provider.id}
            imageSrc={provider.imageSrc}
            alt={`Entrar com ${provider.name}`}
            onClick={() => onSelect?.(provider.id)}
          />
        ))}
      </div>
    </div>
  )
}
