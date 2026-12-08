import { Divider } from '../atoms/Divider.tsx'
import { SocialLoginButton } from '../molecules/SocialLoginButton.tsx'

export type SocialProvider = {
  id: string
  name: string
  imageSrc: string
  width?: number
  height?: number
}

const defaultProviders: SocialProvider[] = [
  { id: 'github', name: 'Github', imageSrc: '/github.png', width: 40, height: 55 },
  { id: 'gmail', name: 'Gmail', imageSrc: '/gmail.png', width: 33, height: 51 },
]

type SocialLoginProps = {
  providers?: SocialProvider[]
  onSelect?: (providerId: string) => void
}

export function SocialLogin({ providers = defaultProviders, onSelect }: SocialLoginProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Divider className="w-full">ou entre com outras contas</Divider>
      <div className="flex gap-6">
        {providers.map((provider) => (
          <SocialLoginButton
            key={provider.id}
            imageSrc={provider.imageSrc}
            imageWidth={provider.width}
            imageHeight={provider.height}
            alt={`Entrar com ${provider.name}`}
            label={provider.name}
            onClick={() => onSelect?.(provider.id)}
          />
        ))}
      </div>
    </div>
  )
}
