import type { ReactNode } from 'react'

type AuthTemplateProps = {
  bannerSrc: string
  bannerAlt: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthTemplate({ bannerSrc, bannerAlt, children, footer }: AuthTemplateProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="grid w-full max-w-5xl gap-12 rounded-[2rem] border border-white/10 bg-surface p-8 md:grid-cols-2 md:p-14">
        <img
          src={bannerSrc}
          alt={bannerAlt}
          className="hidden h-full max-h-[40rem] w-full rounded-sm object-cover md:block"
        />
        <div className="flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-8">{children}</div>
          {footer && <footer className="flex flex-col items-center gap-3">{footer}</footer>}
        </div>
      </div>
    </main>
  )
}
