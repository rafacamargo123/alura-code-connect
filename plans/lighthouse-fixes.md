# Correções do Lighthouse — página `/login` (apps/web)

## Contexto

Lighthouse 13.5 (desktop, throttling simulado) em `http://localhost:5173/login`:
Performance **66**, Acessibilidade 100, Boas práticas 100, SEO **83**.
FCP 2,1 s · LCP 4,6 s · TTI 4,6 s · TBT 0 ms · CLS 0,003. O relatório também registrou um `PROTOCOL_TIMEOUT`, então a medição não é muito estável.

**A medição foi feita no servidor de dev do Vite**, o que distorce boa parte do resultado:

| Achado | Causa | Ação |
|---|---|---|
| JS não minificado (−2,8 MB), JS não usado (−515 KB), payload de 5 MB (3 MB do `react-dom_client.js` de dev, `@vite/client`, `@react-refresh`) | Artefatos do `vite` dev | Nenhuma no código: medir de novo com `build` + `preview` |
| `robots.txt` inválido (21 erros) | Não existe `public/robots.txt`; o fallback de SPA devolve o `index.html` | Criar `robots.txt` |
| Sem meta description | Falta no `index.html` | Adicionar |
| Banner LCP de 1,32 MB em PNG (1344×896, exibido em ~431×640) | Imagem pesada e sem formato moderno (−1,2 MB) | Converter para WebP + `srcset` |
| LCP descoberto tarde, sem `fetchpriority` | Imagem renderizada pelo React depois do JS | `fetchPriority="high"` + dimensões |
| `<img>` sem `width`/`height` (github.png, gmail.png) | Atributos ausentes | Adicionar as dimensões intrínsecas |
| CSS do Google Fonts bloqueia a renderização (330 ms) | `<link rel=stylesheet>` para outra origem no `index.html` | Hospedar a fonte Prompt localmente |

## Mudanças

### 1. SEO: `apps/web/index.html` e `apps/web/public/robots.txt`
- Adicionar `<meta name="description" content="Code Connect: entre ou crie sua conta para se conectar com a comunidade dev.">` (texto ajustável).
- Criar `public/robots.txt`:
  ```
  User-agent: *
  Allow: /
  ```

### 2. Fonte self-hosted (elimina a requisição que bloqueia a renderização)
- `pnpm --filter web add @fontsource/prompt`
- Em `src/main.tsx`, importar só os pesos usados: `@fontsource/prompt/latin-400.css`, `latin-500.css` e `latin-600.css`. Eles já trazem `font-display: swap`.
- Remover do `index.html` os 2 `preconnect` e o `<link>` do Google Fonts.
- `--font-sans` em `src/index.css` continua como `'Prompt'` (o nome da família do fontsource é o mesmo).

### 3. Banners otimizados (maior ganho real no LCP)
- Conversão única, sem dependência nova: `pnpm dlx sharp-cli` gera para cada banner (`banner-login`, `banner-cadastro`) as versões `-640.webp` e `-1280.webp` (largura, qualidade ~75) em `public/`. Os PNGs originais são removidos (o `banner-cadastro.png` tem alfa; conferir se o WebP mantém a transparência, o que o formato suporta).
- `src/components/templates/AuthTemplate.tsx`: trocar `bannerSrc`/`bannerAlt`/`bannerClassName` por uma única prop `banner: { src; srcSet?; alt; width; height; className? }` e renderizar:
  ```tsx
  <img src={banner.src} srcSet={banner.srcSet} sizes="(min-width: 768px) 440px, 0px"
       width={banner.width} height={banner.height} alt={banner.alt}
       fetchPriority="high" decoding="async"
       className={`size-full rounded-sm object-cover ${banner.className ?? ''}`} />
  ```
  `width`/`height` só definem a proporção, porque o `size-full` do CSS continua mandando no tamanho. O `sizes` com `0px` abaixo de `md` faz o navegador escolher a menor variante enquanto o banner está oculto (`hidden md:block`).
- `LoginPage.tsx` / `SignupPage.tsx`: passar o objeto `banner` com `src: '/banner-login-1280.webp'`, `srcSet: '/banner-login-640.webp 640w, /banner-login-1280.webp 1280w'`, `width: 1344`, `height: 896` (e o equivalente para o cadastro).
- O `preload` no `index.html` fica de fora: o mesmo HTML atende `/login` e `/cadastro` e acabaria baixando o banner errado. A descoberta tardia só se resolve de verdade com SSR/prerender, fora do escopo.

### 4. Ícones sociais com dimensões explícitas
- `src/components/molecules/SocialLoginButton.tsx`: novas props `imageWidth`/`imageHeight` repassadas ao `<img>` como `width`/`height`. O `h-8 w-auto` continua controlando o tamanho exibido.
- `src/components/organisms/SocialLogin.tsx`: o tipo `SocialProvider` ganha `width`/`height`; nos padrões ficam github `40×55` e gmail `33×51`.

### 5. Testes (regra do CLAUDE.md: todo componente testado)
- `AuthTemplate.test.tsx`: atualizar para a prop `banner` e verificar `width`, `height`, `srcset` e `fetchpriority="high"`.
- `SocialLoginButton.test.tsx` / `SocialLogin.test.tsx`: verificar `width`/`height` no `<img>`.
- `LoginPage.test.tsx` / `SignupPage.test.tsx`: ajustar se fizerem asserção sobre o `src` do banner.

## Verificação
1. `pnpm web:lint`, `pnpm web:test` e `pnpm web:build` (o `tsc -b` valida a nova API).
2. `pnpm --filter web test:a11y`: o axe precisa continuar limpo.
3. `pnpm --filter web preview` e rodar o Lighthouse (desktop) em `http://localhost:4173/login` e `/cadastro`. Esperado: SEO 100, nenhum aviso de render-blocking, unsized-images ou image-delivery, payload total bem abaixo de 1 MB e LCP < 2,5 s.
4. Conferir visualmente no preview que o enquadramento (`object-[51%_center]` / `object-[60%_center]`) e a fonte Prompt continuam iguais.

Commit sugerido: `perf(web): optimize banners, self-host font and fix lighthouse SEO issues`.
