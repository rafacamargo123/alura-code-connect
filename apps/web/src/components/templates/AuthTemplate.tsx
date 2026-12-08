import type { ReactNode } from 'react'
import { BackgroundDecoration } from '../atoms/BackgroundDecoration.tsx'
import { Logo } from '../atoms/Logo.tsx'

export type AuthBanner = {
  src: string
  srcSet?: string
  alt: string
  width: number
  height: number
  className?: string
}

type AuthTemplateProps = {
  banner: AuthBanner
  decorated?: boolean
  children: ReactNode
  footer?: ReactNode
}

export function AuthTemplate({ banner, decorated = false, children, footer }: AuthTemplateProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-page p-4">
      {decorated && <BackgroundDecoration />}
      <div className="relative grid w-full max-w-5xl gap-12 rounded-4xl border border-black bg-surface p-8 md:grid-cols-2 md:p-14">
        <div className="relative hidden h-full max-h-160 w-full md:block">
          <img
            src={banner.src}
            srcSet={banner.srcSet}
            sizes="(min-width: 768px) 440px, 0px"
            width={banner.width}
            height={banner.height}
            alt={banner.alt}
            fetchPriority="high"
            decoding="async"
            className={`size-full rounded-sm object-cover ${banner.className ?? ''}`}
          />
          <div className="absolute inset-x-0 bottom-9 flex justify-center">
            <Logo />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-80 flex-col justify-between gap-8">
          <div className="flex flex-col gap-8">{children}</div>
          {footer && <footer className="flex flex-col items-center gap-2">{footer}</footer>}
        </div>
      </div>
    </main>
  )
}
