# Página de Login (apps/web)

## Context
O web app é um scaffold Vite puro (App.tsx demo, App.css/index.css, sem Tailwind, sem testes). Vamos implementar a página de Login conforme o mockup (banner à esquerda, formulário à direita, card escuro), seguindo Atomic Design + Tailwind + teste por componente (CLAUDE.md). A página de Cadastro virá depois com o mesmo layout, banner e campos diferentes — então layout e peças de formulário precisam ser reutilizáveis.

## Setup (primeira vez)
- **Tailwind CSS v4** (latest no npm: 4.3.5; `@tailwindcss/vite` suporta Vite 8). Configuração CSS-first: sem `tailwind.config.js` nem PostCSS — plugin do Vite + `@import "tailwindcss"` + tokens em `@theme`.
- `pnpm --filter web add -D tailwindcss@^4 @tailwindcss/vite@^4 vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`
- `vite.config.ts`: plugin `tailwindcss()` + bloco `test` (environment `jsdom`, `setupFiles: ./src/test/setup.ts`, globals). Script `"test": "vitest run"` no web e `web:test` na raiz.
- `src/index.css`: substituir por `@import "tailwindcss";` + `@theme` com tokens do mockup:
  - `--color-page` (#0f1416 fundo), `--color-surface` (#171d1f card), `--color-field` (#888 input), `--color-primary` (#81fe88 verde), `--color-text` (#e1e1e1), `--color-muted`.
  - `--font-sans: "Prompt", sans-serif` (fonte do mockup; carregar via Google Fonts no `index.html`).
- Remover `App.css`, `src/assets/*` demo e o conteúdo demo de `App.tsx`.

## Componentes (src/components/…; teste `*.test.tsx` ao lado de cada um)
**atoms**
- `Button` — variantes `primary` (verde, texto escuro, largura total) ; aceita `icon` à direita (seta →). Props nativas de `<button>`.
- `Input` — campo cinza arredondado, repassa props/ref (`forwardRef` não é necessário em React 19, `ref` é prop).
- `Label`, `Heading` (h1 "Login"), `Text` (subtítulo / texto auxiliar).
- `Checkbox` — checkbox estilizado com borda/check verde.
- `Link` — variantes `underline` (Esqueci a senha) e `primary` (Crie seu cadastro, verde, com ícone opcional).
- `Divider` — linha com texto central ("ou entre com outras contas").
- Ícones inline SVG simples: `ArrowRightIcon`, `ClipboardIcon` (em `atoms/icons/`).

**molecules**
- `FormField` — `Label` + `Input` com `id`/`htmlFor` ligados (reusado no cadastro: nome, email, senha…).
- `RememberForgotRow` — `Checkbox` "Lembrar-me" + `Link` "Esqueci a senha".
- `SocialLoginButton` — botão com `<img>` (`/github.png`, `/gmail.png`; as imagens já contêm o rótulo, então `alt="Entrar com Github"`), prop `onClick`.

**organisms**
- `SocialLogin` — `Divider` + lista de `SocialLoginButton` (providers por prop, default github/gmail); reusável no cadastro.
- `LoginForm` — Heading, subtítulo, `FormField` email/usuário e senha, `RememberForgotRow`, `Button` Login; estado controlado local; prop `onSubmit({ identifier, password, remember })`; valida campos obrigatórios (required nativo).

**templates**
- `AuthTemplate` — card `bg-surface rounded-3xl` centralizado sobre `bg-page`, grid 2 colunas (em mobile o banner some/empilha). Props: `bannerSrc`, `bannerAlt`, `children` (área do formulário), `footer?`. É o ponto de reuso do cadastro (passa outro banner e outro form).

**pages**
- `LoginPage` — `AuthTemplate` com `bannerSrc="/banner.png"`, `LoginForm`, `SocialLogin`, e rodapé "Ainda não tem conta?" + `Link` "Crie seu cadastro!" (href `/cadastro` por ora; sem router ainda). `onSubmit`/social por enquanto apenas `console.log` placeholder (sem integração com API).

`App.tsx` passa a renderizar `<LoginPage />`.

## Testes (Vitest + Testing Library)
- Atoms: renderizam com props principais, variantes aplicam, click dispara handler, Checkbox alterna.
- FormField: label associada ao input (`getByLabelText`).
- SocialLoginButton/SocialLogin: imagens com alt corretos, click chama callback com provider.
- LoginForm: digitar email/senha + marcar lembrar → submit chama `onSubmit` com valores.
- AuthTemplate: renderiza banner (alt) e children.
- LoginPage: smoke test (heading "Login", botões sociais, link de cadastro).

## Verificação
- `pnpm --filter web test`, `pnpm web:lint`, `pnpm web:build`.
- `pnpm web:dev` e comparar visualmente com o mockup (desktop e largura mobile).
