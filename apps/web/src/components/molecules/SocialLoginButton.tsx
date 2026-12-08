import type { ButtonHTMLAttributes } from 'react'

type SocialLoginButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  imageSrc: string
  alt: string
  imageWidth?: number
  imageHeight?: number
  label?: string
}

export function SocialLoginButton({
  imageSrc,
  alt,
  imageWidth,
  imageHeight,
  label,
  className = '',
  ...props
}: SocialLoginButtonProps) {
  return (
    <button
      type="button"
      className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg p-1 transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-primary ${className}`}
      {...props}
    >
      <img src={imageSrc} alt={alt} width={imageWidth} height={imageHeight} className="h-8 w-auto" />
      {label && (
        <span aria-hidden="true" className="text-xs text-text">
          {label}
        </span>
      )}
    </button>
  )
}
