import type { ReactNode } from 'react'
import { SideMenu } from '../organisms/SideMenu.tsx'

/** Estrutura das telas logadas e públicas do app: menu lateral + conteúdo (feed, post, publicar). */
export function AppTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-page">
      <div className="mx-auto flex max-w-300 flex-col gap-6 px-4 pt-6 pb-32 md:flex-row md:gap-7 md:px-0 md:py-14">
        <SideMenu />
        <main className="min-w-0 flex-1 md:max-w-249">{children}</main>
      </div>
    </div>
  )
}
