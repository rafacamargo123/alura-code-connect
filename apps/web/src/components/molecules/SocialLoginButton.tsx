import type { ButtonHTMLAttributes } from 'react'

type SocialLoginButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  imageSrc: string
  alt: string
}

export function SocialLoginButton({ imageSrc, alt, className = '', ...props }: SocialLoginButtonProps) {
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-lg p-1 transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-primary ${className}`}
      {...props}
    >
      <img src={imageSrc} alt={alt} className="h-14 w-auto" />
    </button>
  )
}
