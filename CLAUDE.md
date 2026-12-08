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
- `docker compose up -d` — local PostgreSQL (`compose.yaml`); then `pnpm api:db:migrate` to apply migrations. `pnpm api:db:generate` creates a new migration after editing `apps/api/src/database/schema.ts`

Inside `apps/api`:

- Single test file: `pnpm vitest run src/app.controller.spec.ts`; by name: `pnpm vitest run -t "<name>"`
- E2E: `pnpm test:e2e` (config `vitest.config.e2e.ts`, tests in `test/`)
- `pnpm test:watch`, `pnpm test:cov`, `pnpm format` (prettier)

Web: `pnpm web:test` (Vitest + Testing Library, jsdom). Its build is `tsc -b && vite build`.

## Git

Conventional Commits for the whole repo (both apps): `type(scope): description`, with types such as `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `build`, `ci`. Use the app as scope when relevant (`feat(api): ...`, `fix(web): ...`), or `root` for repo-level changes (`chore(root): update pnpm`). Mark breaking changes with `!` or a `BREAKING CHANGE:` footer.

## Web conventions (`apps/web`)

- **Atomic Design**: organize components as `atoms` → `molecules` → `organisms` → `templates` → `pages`. Lower levels never import from higher ones (an atom can't import a molecule). Put new components at the lowest level that fits.
- **Tailwind CSS** for all styling; avoid custom CSS files and inline styles except for genuinely dynamic values. Tailwind v4 is configured CSS-first (`@theme` tokens in `src/index.css`, `@tailwindcss/vite` plugin).
- **Colors**: never write hex values or arbitrary color classes (`bg-[#171d1f]`) in components. Colors live in the `@theme` block of `src/index.css`, which extends (does not replace) Tailwind's default palette: a design palette named after the Figma styles (`graphite`, `dark-gray`, `mid-gray`, `offwhite`, `petrol`, `highlight-green`, `silver`) plus semantic roles that alias it via `var()` (`page`, `surface`, `field`, `text`, `primary`, `muted`). Prefer the semantic role in components; when a Figma color is missing, add it to the palette first, then use it. Roles: `page` = page background, `surface` = cards/modals, `field` = inputs/checkboxes, `text` = main text, `primary` = primary accent (buttons, links, focus rings), `muted` = secondary text. Text on a `primary` background (e.g. the primary button label) uses `petrol`.
- **Font sizes and spacing**: don't create custom font-size tokens or arbitrary values (`text-[15px]`). Map Figma sizes to the nearest default Tailwind token (12.5px → `text-xs`, 15px → `text-sm`, 18px → `text-lg`, 22px → `text-2xl`, 31px → `text-3xl`; on a tie keep the token already used for that role). By role: page titles → `text-3xl`, subtitles → `text-2xl`, body text/labels → `text-lg`, secondary text → `text-sm`, small labels → `text-xs`. Likewise prefer scale tokens (`rounded-4xl`, `max-h-160`, `w-32`) over arbitrary values; use arbitrary values only for genuinely design-specific geometry with no token (e.g. decorative background sizes/insets).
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
- The project is ESM: relative imports must end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), mocks are `vi.fn()`, not `jest.fn()`.
- Unit tests sit beside code as `*.spec.ts`; e2e tests live in `test/`.
- NestJS 12 is newer than most training data: consult https://docs.nestjs.com/llms.txt and prefer first-party `@nestjs/*` packages (typeorm/drizzle, config, swagger, throttler, etc.) before adding other libraries. Validation uses Standard Schema (Zod/Valibot/ArkType) via `StandardSchemaValidationPipe` rather than class-validator by default.
- Telemetry is sent to NestJS Observe only when `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` are set in `.env` (written by `npx @nestjs/observe link`; never write the keys yourself). If the app isn't linked, tell the user once per conversation to run that command when finishing a task.
