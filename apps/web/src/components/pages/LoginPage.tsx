import { useState, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { getAuthErrorMessage } from '../../auth/authErrors.ts'
import { useAuth } from '../../auth/AuthContext.ts'
import { getRedirectTarget } from '../../auth/redirect.ts'
import { ClipboardIcon } from '../atoms/icons/ClipboardIcon.tsx'
import { Link } from '../atoms/Link.tsx'
import { Text } from '../atoms/Text.tsx'
import { LoginForm, type LoginValues } from '../organisms/LoginForm.tsx'
import { SocialLogin } from '../organisms/SocialLogin.tsx'
import { AuthTemplate } from '../templates/AuthTemplate.tsx'

function handleSocialLogin(providerId: string) {
  // TODO: integrar login social
  console.log('social login', providerId)
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  async function handleLogin(values: LoginValues) {
    setSubmitting(true)
    setError(undefined)
    try {
      await login(values)
      await navigate(getRedirectTarget(location.state), { replace: true })
    } catch (err) {
      setError(getAuthErrorMessage(err, 'login'))
      setSubmitting(false)
    }
  }

  function goToSignup(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    void navigate('/cadastro', { state: location.state })
  }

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
          <Link href="/cadastro" onClick={goToSignup} variant="primary" icon={<ClipboardIcon />}>
            Crie seu cadastro!
          </Link>
        </>
      }
    >
      <LoginForm onSubmit={handleLogin} submitting={submitting} error={error} />
      <SocialLogin onSelect={handleSocialLogin} />
    </AuthTemplate>
  )
}
