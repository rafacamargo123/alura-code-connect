# Backend: cadastro, login (JWT) e usuário logado — `apps/api`

## Context
A API ainda é um scaffold (só `AppController`/`AppService` de exemplo). O front já tem a tela de login, então
agora precisamos de 3 endpoints: cadastro, login com JWT e dados do usuário logado, todos documentados no
Swagger (entradas e saídas). Por enquanto a persistência fica **só em memória** (arrays), sem ORM nem banco.
Decisões que você tomou: seguir o padrão atual da doc do NestJS 12 (**`@nestjs/authentication`**) e usar
**rotas REST** com versionamento `/v1`.

## Endpoints
| Método | Rota | Auth | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/v1/users` | `@Public()` | `201` + `Location: /v1/users/{id}` + corpo `UserResponse` | `409` e-mail já cadastrado, `422` validação |
| POST | `/v1/tokens` (login) | `@Public()` | `201` + `{ accessToken, expiresIn }` | `401` credenciais inválidas (mensagem genérica), `422` |
| GET | `/v1/users/me` | Bearer | `200` + `UserResponse` | `401` |

`UserResponse` = `{ id, name, email, createdAt }`. O hash da senha nunca aparece na resposta.

## Dependências (`apps/api`)
- `@nestjs/authentication`: guard global, `@Public()`, `JwtBearerProvider`, `TokenService`, `@CurrentUser()` e `PasswordHasher` (scrypt nativo, sem dependência nativa).
- `@nestjs/swagger`
- `@nestjs/config`, para ler `JWT_SECRET` do `.env`
- `zod` (≥ 4.2): o Swagger converte schemas de request sem configuração extra.

Crio também um `apps/api/.env.example` com `JWT_SECRET=` (mínimo de 32 bytes; para gerar: `openssl rand -base64 32`).
Antes de rodar a API você precisa colocar esse valor no `.env`. Eu não escrevo segredos.

## Estrutura de arquivos
```
src/
  setup-app.ts                  # configureApp(app): versionamento URI (defaultVersion '1'),
                                #   StandardSchemaValidationPipe({ errorHttpStatusCode: 422 }), filtro de erros
  common/problem-details.filter.ts   # ExceptionFilter global → application/problem+json (RFC 9457)
  users/
    user.entity.ts              # type User { id, name, email, passwordHash, createdAt }
    users.repository.ts         # array em memória: create, findById, findByEmail (e-mail normalizado em lowercase)
    users.service.ts            # register(): 409 se o e-mail existir; senha com PasswordHasher.hash()
    users.schemas.ts            # createUserSchema (name trim min 1, email, password min 8),
                                #   userResponseSchema, toUserResponse()
    users.controller.ts         # POST /v1/users (@Public), GET /v1/users/me (@ApiBearerAuth, @CurrentUser())
    users.module.ts             # exporta UsersRepository
  auth/
    jwt-auth.provider.ts        # JwtAuth extends JwtBearerProvider<User>; validate({ sub }) → repo.findById(sub)
    tokens.schemas.ts           # createTokenSchema (email, password), tokenResponseSchema
    tokens.controller.ts        # POST /v1/tokens (@Public): busca por e-mail + PasswordHasher.verify(),
                                #   depois tokenService.issue(user.id, { method: 'password' })
    auth.module.ts              # AuthenticationModule.forRootAsync({ useFactory: config => ({
                                #   accessToken: { key: JWT_SECRET, issuer, audience, ttl: '15m' },
                                #   refreshToken: false }) })
```
- `app.module.ts`: importar `ConfigModule.forRoot({ isGlobal: true })`, `UsersModule` e `AuthModule`, mantendo o `ObserveModule`.
  O `AppController` de exemplo recebe `@Public()` e fica `VERSION_NEUTRAL`, para o `GET /` e o e2e atual continuarem funcionando.
- `main.ts`: chamar `configureApp(app)`. Fora de produção, montar o Swagger em `/docs` com
  `new DocumentBuilder().setTitle('Code Connect API').setVersion('1.0').addBearerAuth().build()`
  (a doc avisa que o Swagger fica exposto sem guard, por isso só fora de produção).

## Swagger (entradas e saídas)
- **Entradas:** `@Body({ schema: createUserSchema })` com o `StandardSchemaValidationPipe` global. O Swagger gera o request body sozinho a partir do schema Zod.
- **Saídas:** a doc não traz suporte a Zod nos decorators de resposta. Por isso uso
  `@ApiCreatedResponse/@ApiOkResponse({ schema: z.toJSONSchema(userResponseSchema, { target: 'openapi-3.0' }) })`.
  Os erros também são documentados (`@ApiConflictResponse`, `@ApiUnprocessableEntityResponse`, `@ApiUnauthorizedResponse`)
  com o schema de problem details. Na verificação confiro se o `/docs-json` saiu correto.
- `@ApiTags('users')` / `@ApiTags('tokens')`, mais `@ApiBearerAuth()` no `GET /v1/users/me`.

## Riscos e pontos a confirmar na implementação
- O `@nestjs/authentication` é novo e a doc dele é longa. Vou conferir as assinaturas reais nos `.d.ts` instalados
  (`TokenService.issue`, `refreshToken: false`, se é preciso um store de sessão/refresh e se ele aceita implementação em memória).
  Se o módulo exigir um store, faço um em memória, no mesmo espírito dos arrays.
- O `Location` aponta para `/v1/users/{id}`, mas não existe `GET /v1/users/:id`, porque ele não está no escopo. Se você quiser, adiciono depois.
- Confirmar se o 401 do guard passa pelo filtro de problem+json. Se o pacote já formatar a resposta, mantenho o formato dele.

## Testes
- Unit (`*.spec.ts` ao lado do código):
  - `users.repository.spec.ts`: criar e buscar por e-mail, sem diferenciar maiúsculas.
  - `users.service.spec.ts`: register gera hash da senha, e-mail duplicado dá `409`.
- E2E (`test/auth.e2e-spec.ts`, com `JWT_SECRET` de teste definido no `vitest.config.e2e.ts`, aplicando `configureApp`):
  - cadastro → `201` + `Location`, sem senha no corpo
  - e-mail duplicado → `409`
  - corpo inválido → `422` em `application/problem+json`
  - login correto → `201` com `accessToken`; senha errada → `401`
  - `GET /v1/users/me` sem token → `401`; com token → `200` e os dados do usuário
- Ajustar `test/app.e2e-spec.ts` para usar `configureApp` também.

## Verificação
1. `pnpm --filter api add @nestjs/authentication @nestjs/swagger @nestjs/config zod`
2. `pnpm api:lint`, `pnpm api:build`, `pnpm api:test`, `pnpm --filter api test:e2e`
3. Colocar o `JWT_SECRET` no `.env`, rodar `pnpm api:dev`, abrir `http://localhost:3000/docs` e conferir
   os 3 endpoints com schemas de request/response e o botão "Authorize" (Bearer). Fazer o fluxo pela UI:
   cadastro → login → copiar o token → Authorize → `GET /v1/users/me`.
4. Commits em Conventional Commits, por exemplo `feat(api): add user registration, JWT login and current user endpoints`.
