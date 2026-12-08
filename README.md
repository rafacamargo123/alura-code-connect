# Code Connect

Rede social para pessoas desenvolvedoras compartilharem projetos. Cada publicação tem título, descrição, código, tags e uma imagem de capa. É possível buscar e filtrar no feed, curtir, comentar (com respostas), compartilhar, seguir outras pessoas e ter um perfil com foto e bio.

- **Feed e publicações:** busca full text em português, filtro por tags e ordenação por recentes ou populares.
- **Perfil:** próprio e de outros usuários, com as abas Meus projetos, Aprovados (posts com curtidas) e Compartilhados (posts com compartilhamentos). As "conexões" são os seguidores.
- **Acesso:** feed, posts e perfis são públicos. Publicar, curtir, comentar e seguir exigem login.

## Stack

Monorepo com [pnpm workspaces](https://pnpm.io/workspaces) (`apps/*`):

| App | O que é | Tecnologias |
| --- | --- | --- |
| [`apps/api`](apps/api) | API REST (`/v1`) | NestJS 12, PostgreSQL com Drizzle ORM, JWT com refresh token, Zod, armazenamento S3 com `@nestjs/storage`, `sharp`, Swagger, Vitest |
| [`apps/web`](apps/web) | Interface | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Vitest + Testing Library, Playwright + axe (acessibilidade) |

A infraestrutura local (PostgreSQL, dbgate e RustFS, um S3 compatível) roda com Docker Compose. As convenções de código estão em [`CLAUDE.md`](CLAUDE.md).

## Pré-requisitos

- [Node.js](https://nodejs.org) LTS recente (desenvolvido com a 22)
- [pnpm](https://pnpm.io/installation)
- [Docker](https://docs.docker.com/get-docker/) com Compose

## Como rodar

```bash
# 1. Dependências
pnpm install

# 2. Infraestrutura (PostgreSQL, dbgate e RustFS)
docker compose up -d

# 3. Variáveis de ambiente
cp apps/api/.env.example apps/api/.env   # preencha JWT_SECRET (ex.: openssl rand -base64 32)
cp apps/web/.env.example apps/web/.env   # pode ficar como está em desenvolvimento

# 4. Banco de dados
pnpm api:db:migrate
pnpm api:db:seed   # opcional: usuários, posts, curtidas e comentários de exemplo

# 5. API e web juntos
pnpm dev
```

| Serviço | Endereço |
| --- | --- |
| Web | http://localhost:5173 |
| API | http://localhost:3000 |
| Documentação da API (Swagger, fora de produção) | http://localhost:3000/docs |
| dbgate (cliente do banco) | http://localhost:2999 |
| Console do RustFS (S3) | http://localhost:9001 (`rustfsadmin` / `rustfsadmin`) |

Com o seed, entre com `<nome>@seed.codeconnect.dev` e a senha `codeconnect123` (por exemplo `julio@seed.codeconnect.dev`). O seed se recusa a rodar com `NODE_ENV=production`.

## Comandos

Todos a partir da raiz do repositório:

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | API e web em modo desenvolvimento |
| `pnpm web:dev` / `pnpm api:dev` | Só um dos dois |
| `pnpm build` | Build de todos os apps |
| `pnpm lint` | Lint de todos os apps |
| `pnpm api:test` | Testes da API |
| `pnpm web:test` | Testes da web |
| `pnpm --filter api test:e2e` | Testes e2e da API |
| `pnpm --filter web test:a11y` | Acessibilidade (WCAG AA) com Playwright e axe |
| `pnpm api:db:generate` | Gera uma migration depois de alterar `apps/api/src/database/schema.ts` |
| `pnpm api:db:migrate` | Aplica as migrations |
| `pnpm api:db:seed` | Popula o banco com dados de exemplo |

Os testes não usam banco real: a API usa PGlite em memória e a acessibilidade simula a API no navegador, então nenhum dos dois precisa de backend ou Docker.

## Estrutura

```
apps/
  api/   NestJS: src/ (módulos users, posts, comments, tags, images, auth), drizzle/ (migrations), test/ (e2e)
  web/   React: src/components (atoms, molecules, organisms, templates, pages), src/services, e2e/ (acessibilidade)
compose.yaml   PostgreSQL, dbgate e RustFS
```
