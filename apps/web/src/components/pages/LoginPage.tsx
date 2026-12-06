import { ClipboardIcon } from '../atoms/icons/ClipboardIcon.tsx'
import { Link } from '../atoms/Link.tsx'
import { Text } from '../atoms/Text.tsx'
import { LoginForm, type LoginValues } from '../organisms/LoginForm.tsx'
import { SocialLogin } from '../organisms/SocialLogin.tsx'
import { AuthTemplate } from '../templates/AuthTemplate.tsx'

function handleLogin(values: LoginValues) {
  // TODO: integrar com a API de autenticação
  console.log('login', values.identifier, values.remember)
}

function handleSocialLogin(providerId: string) {
  // TODO: integrar login social
  console.log('social login', providerId)
}

export function LoginPage() {
  return (
    <AuthTemplate
      bannerSrc="/banner.png"
      bannerAlt="Pessoa programando em um laptop, com o logo Code Connect"
      footer={
        <>
          <Text>Ainda não tem conta?</Text>
          <Link href="/cadastro" variant="primary" icon={<ClipboardIcon />}>
            Crie seu cadastro!
          </Link>
        </>
      }
    >
      <LoginForm onSubmit={handleLogin} />
      <SocialLogin onSelect={handleSocialLogin} />
    </AuthTemplate>
  )
}
