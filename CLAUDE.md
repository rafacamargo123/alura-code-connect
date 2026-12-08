# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

pnpm workspace (`apps/*`) with two independent apps and a single git repo at the root (apps must not have their own `.git`; each has its own `.gitignore`):

- `apps/api` — NestJS 12 backend (ESM, Vitest, oxlint type-aware). Early scaffold: `src/main.ts` boots the app and listens on `PORT` (default 3000); `src/app.module.ts` is the root module (also registers `ObserveModule` for NestJS Observe telemetry); `AppController`/`AppService` are samples.
- `apps/web` — React 19 + Vite 8 + TypeScript frontend (oxlint). Early scaffold.

There is no shared package yet; the apps don't import from each other.

## Commands

Run from the repo root (scripts proxy to the apps via `pnpm --filter`):

- `pnpm install`
- `pnpm dev` — runs web and api dev servers in parallel
- `pnpm web:dev` / `pnpm api:dev` — one app only
- `pnpm build` / `pnpm lint` — all apps (`web:build`, `api:build`, `web:lint`, `api:lint` for one)
- `pnpm web:preview` — serve the web production build locally
- `pnpm api:test` — API unit tests (Vitest)
- `docker compose up -d` — local PostgreSQL, dbgate, and RustFS (S3-compatible storage for post thumbnails; API on `:9000`, web console on http://localhost:9001, default credentials `rustfsadmin`/`rustfsadmin`; the one-shot `rustfs-init` creates the public-read `code-connect` bucket). Then `pnpm api:db:migrate` to apply migrations. `pnpm api:db:generate` creates a new migration after editing `apps/api/src/database/schema.ts`
- `pnpm api:db:seed` — fills the database with mock users (`<name>@seed.codeconnect.dev`, password `codeconnect123`), posts, tags, likes and comments, and uploads the sample thumbnails to S3 (needs the compose services and the `S3_*` vars in `.env`). Re-runnable; refuses to run with `NODE_ENV=production`

Inside `apps/api`:

- Single test file: `pnpm vitest run src/app.controller.spec.ts`; by name: `pnpm vitest run -t "<name>"`
- E2E: `pnpm test:e2e` (config `vitest.config.e2e.ts`, tests in `test/`)
- `pnpm test:watch`, `pnpm test:cov`, `pnpm format` (prettier). Don't run `pnpm format` over the whole API: it rewrites many files you didn't touch (the working tree is CRLF); format only your files (`pnpm exec prettier --write <files>`)

Web: `pnpm web:test` (Vitest + Testing Library, jsdom). Its build is `tsc -b && vite build`. Accessibility (axe, WCAG AA) runs in `apps/web` with `pnpm test:a11y`; it simulates the API in the browser (`e2e/support/mockApi.ts`), so it needs no backend.

## Git

Conventional Commits for the whole repo (both apps): `type(scope): description`, with types such as `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `build`, `ci`. Use the app as scope when relevant (`feat(api): ...`, `fix(web): ...`), or `root` for repo-level changes (`chore(root): update pnpm`). Mark breaking changes with `!` or a `BREAKING CHANGE:` footer.

## CI

- `.github/workflows/claude-review.yml` must keep `id-token: write`: `claude-code-action` fails with "Could not fetch an OIDC token" without it, even when authenticating with `anthropic_api_key`. Don't remove it for least privilege (a review bot suggested that once; it broke the job).

## Web conventions (`apps/web`)

- **Atomic Design**: organize components as `atoms` → `molecules` → `organisms` → `templates` → `pages`. Lower levels never import from higher ones (an atom can't import a molecule). Put new components at the lowest level that fits.
- **Tailwind CSS** for all styling; avoid custom CSS files and inline styles except for genuinely dynamic values. Tailwind v4 is configured CSS-first (`@theme` tokens in `src/index.css`, `@tailwindcss/vite` plugin).
- **Colors**: never write hex values or arbitrary color classes (`bg-[#171d1f]`) in components. Colors live in the `@theme` block of `src/index.css`, which extends (does not replace) Tailwind's default palette: a design palette named after the Figma styles (`graphite`, `dark-gray`, `mid-gray`, `offwhite`, `petrol`, `highlight-green`, `silver`) plus semantic roles that alias it via `var()` (`page`, `surface`, `field`, `text`, `primary`, `muted`). Prefer the semantic role in components; when a Figma color is missing, add it to the palette first, then use it. Roles: `page` = page background, `surface` = cards/modals, `field` = inputs/checkboxes, `text` = main text, `primary` = primary accent (buttons, links, focus rings), `muted` = secondary text. Text on a `primary` background (e.g. the primary button label) uses `petrol`.
- **Font sizes and spacing**: don't create custom font-size tokens or arbitrary values (`text-[15px]`). Map Figma sizes to the nearest default Tailwind token (12.5px → `text-xs`, 15px → `text-sm`, 18px → `text-lg`, 22px → `text-2xl`, 31px → `text-3xl`; on a tie keep the token already used for that role). By role: page titles → `text-3xl`, subtitles → `text-2xl`, body text/labels → `text-lg`, secondary text → `text-sm`, small labels → `text-xs`. Likewise prefer scale tokens (`rounded-4xl`, `max-h-160`, `w-32`) over arbitrary values; use arbitrary values only for genuinely design-specific geometry with no token (e.g. decorative background sizes/insets).
- **Shared layouts**: every screen after login/signup renders inside `AppTemplate` (side menu + `<main>`), wired as a layout route in `App.tsx`. The feed and the post page share `PostCard` (`variant="feed" | "detail"`); extend it instead of duplicating post markup. The last menu item depends on the session (`Login` for visitors, `Sair` when authenticated). Feed (`/`), post (`/posts/:id`) and other users' profiles (`/perfil/:id`) are public; liking, commenting and following send visitors to `/login` (the guard keeps `state.from` so they return afterwards); `/publicar`, `/perfil` (own profile) and `/perfil/editar` are behind `RequireAuth`. `ProfilePage` is shared by the own profile and other users': "Seguir" (`FollowButton`) only shows when the profile isn't the authenticated user's (which gets "Editar perfil" instead); tabs Meus projetos/Aprovados/Compartilhados are `listPosts({ author, has })` with `has` = `likes`/`shares`, and tab/page live in the URL. `AuthorBadge` and comment authors link to `/perfil/:id`.
- **Shadow and class conflicts**: the design's editor shadow is the `shadow-editor` theme token. Don't override a component's own utilities through `className` (e.g. `px-4` on top of the `px-6` that `Button` already sets): Tailwind doesn't resolve conflicts by class order. Add a variant/prop to the component instead (`Button` has `variant`, `size`, `fullWidth`). A link that must look like a button (e.g. "Editar perfil") uses `buttonClasses({ variant, size, fullWidth })` from `atoms/buttonClasses.ts`, the same classes `Button` uses, instead of copying them.
- **Accessible names**: when a control shows visible text (e.g. the counters on a post card), let its name come from the content (visible text plus an `sr-only` label) rather than `aria-label`, so it contains the visible text (WCAG 2.5.3).
- **Every component must have a test** covering its essential usage (renders with its main props, key interaction/state, accessibility where applicable — accessible names, roles, labels). Keep the test beside the component as `ComponentName.test.tsx`. A component without a test is incomplete.

## API conventions (see `apps/api/AGENTS.md`)

### REST

Follow REST principles strictly:

- Resource-oriented URLs: plural nouns, no verbs (`/users/:id/posts`, not `/getUserPosts`); lowercase, hyphenated; nest only to express real ownership, and never deeper than two levels.
- Use HTTP methods by semantics: `GET` (safe, idempotent, no body), `POST` (create → `201` + `Location` header), `PUT` (full replace, idempotent), `PATCH` (partial update), `DELETE` (idempotent, `204`).
- Correct status codes: `200`, `201`, `204`, `400` (malformed), `401`/`403` (unauthenticated/unauthorized), `404`, `409` (conflict), `422` (validation), `429`; never `200` with an error body.
- Stateless: no server-side session state; each request carries what it needs.
- Consistent error format across all endpoints (suggest RFC 9457 `application/problem+json`).
- Collections: pagination (`?page=1&limit=20`), filtering and sorting via query params; never return unbounded lists.
- Content negotiation via `Accept`/`Content-Type` (JSON by default); use caching headers (`ETag`, `Cache-Control`) where applicable.
- Version the API (e.g. URI prefix `/v1`) before introducing breaking changes.

- **Database**: PostgreSQL through Drizzle ORM (`@nestjs/drizzle`, `DrizzleModule` in `app.module.ts`, injected with `@InjectDrizzle()`). Schema in `src/database/schema.ts`, migrations in `apps/api/drizzle/` (commit them). Requires `DATABASE_URL` in `.env` (see `.env.example`). Tests never touch a real database: unit/e2e tests use in-process PGlite via `test/support/test-db.ts` (the e2e override `getDrizzleToken()`).
- **Posts**: `posts`, `tags`/`post_tags`, `post_likes` and `comments` (replies are one level deep) live in `schema.ts`. Posts have a generated `search_vector` (Portuguese full text, GIN index) queried with `websearch_to_tsquery` by `GET /v1/posts?q=`; the same endpoint takes `tags` (comma-separated slugs, all required), `sort=recent|popular`, `page`/`limit`. Collections use the `{ data, meta }` envelope from `src/common/pagination.ts`. Anonymous visitors can read posts/comments and count shares; likes, comments, post creation and image upload require a token (`@Authenticate({ optional: true })` on reads that also report `likedByMe`).
- **Auth**: `POST /v1/tokens` (login) returns `{ accessToken, refreshToken, expiresIn }`; the access JWT lasts 15 min. `POST /v1/token-refreshes` rotates the single-use refresh token (30 d, 90 d absolute per family; reusing a spent one revokes the whole family) and `POST /v1/token-revocations` (body `{ refreshToken }`, always `204`) logs out; both are resource-style (no verbs, no body on `DELETE`). The three token endpoints are rate limited with `@nestjs/throttler` (`429`; set `TRUST_PROXY` behind a reverse proxy, or every client shares one limit, and note the default storage is per process), and responses are built explicitly from `{ accessToken, refreshToken, expiresIn }`. `@nestjs/authentication` runs with `refreshToken` on and refuses in-memory storage in production, so tokens live hashed in `refresh_tokens` / `revoked_refresh_families` through `DrizzleRefreshTokenStore` (registered with `AuthenticationStorage.registerSource`). Expired families are cleaned up probabilistically (1% of saves), off the hot path. The library's `familyId` is a random string, not a UUID: keep that column `text`.
- **Web session** (`apps/web/src/services`): `tokenStorage` keeps access + refresh token (localStorage when "remember", else sessionStorage); `get()` returns `null` for an expired access token but never clears it, the session ends only when the refresh token is refused. `http.ts` refreshes before a request when the access token expired and once on a 401, single-flight and across tabs (Web Locks), because refresh tokens are single use and a concurrent reuse revokes the session. Calls that manage the session itself (refresh, logout) go through `plainHttp`, which has no interceptors. Only a `401` from the refresh ends the session (429/5xx/network keep it); a lost session rejects the request with a 401 `ApiError` and runs the unauthorized handler once. The refresh token lives in `localStorage` ("remember") by design, so XSS is the main risk: keep a strict CSP. Known limitation: duplicating a tab copies `sessionStorage`, and the two tabs then share one refresh token, so the server revokes the session on reuse.
- **Storage**: thumbnails go to an S3-compatible bucket through first-party `@nestjs/storage` (`StorageModule.forRootAsync` with an `S3Disk` in `app.module.ts`; inject the default disk as `StorageDisk`). Posts store only the object key (`posts/<uuid>.<ext>`), and the API builds public URLs with `disk.url(key)`. A post without a thumbnail returns `thumbnailUrl: null` and the web app renders a placeholder. Env: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PUBLIC_URL` (see `.env.example`). E2E tests override `StorageDisk` with an `InMemoryDisk`.
- The project is ESM: relative imports must end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), mocks are `vi.fn()`, not `jest.fn()`.
- Unit tests sit beside code as `*.spec.ts`; e2e tests live in `test/`.
- NestJS 12 is newer than most training data: consult https://docs.nestjs.com/llms.txt and prefer first-party `@nestjs/*` packages (typeorm/drizzle, config, swagger, throttler, etc.) before adding other libraries. Validation uses Standard Schema (Zod/Valibot/ArkType) via `StandardSchemaValidationPipe` rather than class-validator by default.
- Telemetry is sent to NestJS Observe only when `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` are set in `.env` (written by `npx @nestjs/observe link`; never write the keys yourself). If the app isn't linked, tell the user once per conversation to run that command when finishing a task.
