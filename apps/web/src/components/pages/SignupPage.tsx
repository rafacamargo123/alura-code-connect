import { useState, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { getAuthErrorMessage } from '../../auth/authErrors.ts'
import { useAuth } from '../../auth/AuthContext.ts'
import { getRedirectTarget } from '../../auth/redirect.ts'
import { LoginIcon } from '../atoms/icons/LoginIcon.tsx'
import { Link } from '../atoms/Link.tsx'
import { Text } from '../atoms/Text.tsx'
import { SignupForm, type SignupValues } from '../organisms/SignupForm.tsx'
import { SocialLogin } from '../organisms/SocialLogin.tsx'
import { AuthTemplate } from '../templates/AuthTemplate.tsx'

function handleSocialLogin(providerId: string) {
  // TODO: integrar login social
  console.log('social login', providerId)
}

export function SignupPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  async function handleSignup(values: SignupValues) {
    setSubmitting(true)
    setError(undefined)
    try {
      await register(values)
      await navigate(getRedirectTarget(location.state), { replace: true })
    } catch (err) {
      setError(getAuthErrorMessage(err, 'register'))
      setSubmitting(false)
    }
  }

  function goToLogin(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    void navigate('/login', { state: location.state })
  }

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
          <Link href="/login" onClick={goToLogin} variant="primary" icon={<LoginIcon />}>
            Faça seu login!
          </Link>
        </div>
      }
    >
      <SignupForm onSubmit={handleSignup} submitting={submitting} error={error} />
      <SocialLogin onSelect={handleSocialLogin} />
    </AuthTemplate>
  )
}
