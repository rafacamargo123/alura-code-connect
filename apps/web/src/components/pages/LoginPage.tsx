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
      banner={{
        src: '/banner-login-1280.webp',
        srcSet: '/banner-login-640.webp 640w, /banner-login-1280.webp 1280w',
        alt: 'Mulher sorrindo em frente a um laptop, cercada por telas com interface futurista',
        width: 1344,
        height: 896,
        className: 'object-[51%_center]',
      }}
      decorated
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
