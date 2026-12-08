import { LoginIcon } from '../atoms/icons/LoginIcon.tsx'
import { Link } from '../atoms/Link.tsx'
import { Text } from '../atoms/Text.tsx'
import { SignupForm, type SignupValues } from '../organisms/SignupForm.tsx'
import { SocialLogin } from '../organisms/SocialLogin.tsx'
import { AuthTemplate } from '../templates/AuthTemplate.tsx'

function handleSignup(values: SignupValues) {
  // TODO: integrar com a API de cadastro
  console.log('signup', values.name, values.email, values.remember)
}

function handleSocialLogin(providerId: string) {
  // TODO: integrar login social
  console.log('social login', providerId)
}

export function SignupPage() {
  return (
    <AuthTemplate
      banner={{
        src: '/banner-cadastro-1280.webp',
        srcSet: '/banner-cadastro-640.webp 640w, /banner-cadastro-1280.webp 1280w',
        alt: 'Mulher programando em frente a telas com interface futurista',
        width: 1344,
        height: 896,
        className: 'object-[60%_center]',
      }}
      decorated
      footer={
        <div className="flex w-full items-center gap-2">
          <Text className="text-lg">Já tem conta?</Text>
          <Link href="/login" variant="primary" icon={<LoginIcon />}>
            Faça seu login!
          </Link>
        </div>
      }
    >
      <SignupForm onSubmit={handleSignup} />
      <SocialLogin onSelect={handleSocialLogin} />
    </AuthTemplate>
  )
}
