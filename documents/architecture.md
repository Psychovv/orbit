# Arquitetura do Orbit

Como o sistema está organizado hoje: camadas, modos de dados, autenticação, banco, regras de domínio e integrações. Este documento descreve o **comportamento atual**, não um plano de produto.

## Visão geral

O Orbit é um app Next.js 16 (App Router) com quatro módulos: hub (`/`), tarefas, finanças e hábitos, mais configurações e um painel de administração. A mesma UI serve dois modos de persistência, escolhidos pela variável `NEXT_PUBLIC_DATA_SOURCE` (embutida no bundle no build):

| Modo | Persistência | Login | Uso típico |
|---|---|---|---|
| `local` (padrão se omitido) | `localStorage` do navegador | Não em dev (ver [Autenticação](#autenticação)) | Demo, testes rápidos |
| `http` | Route Handlers + SQLite/Turso | Obrigatório | Dev com banco local e produção (Vercel) |

O switch fica em [`src/config/data-source.ts`](../src/config/data-source.ts): monta o objeto `repositories` com implementações **local** ou **http** da mesma interface. Componentes e hooks nunca falam com `localStorage` ou Drizzle direto, só com essa interface.

```
UI (app/ + features/*/components)
        │
        ▼
hooks (TanStack Query) ──► repositories (local | http)
                                │
              ┌─────────────────┴──────────────────┐
              ▼                                    ▼
   localStorage (+ migração v1)          Route Handlers (/api/…)
                                                   │
                                                   ▼
                                  src/server (auth, Drizzle, Pluggy, rate limit)
```

## Organização do código

```
src/
  app/        Rotas, layouts, providers e Route Handlers
  features/   Domínios de produto (um diretório por módulo)
  shared/     UI base, efeitos visuais, date-utils, local-store, query-cache, schemas Zod
  server/     Só servidor: auth, Drizzle e repositórios, Pluggy, rate limit
  config/     data-source (local ↔ http), auth-config, CSP
  proxy.ts    Guarda de sessão + CSP com nonce (o "proxy" do Next 16, antigo middleware)
scripts/
  db-push.mjs   drizzle-kit push seguro, usado pelo build
  pluggy.mts    CLI de administração dos webhooks da Pluggy
```

### Features

Cada domínio em `src/features/<nome>/` segue o mesmo formato:

| Pasta | Papel |
|---|---|
| `domain/` | Regras puras e schemas Zod, testáveis sem React (`*.test.ts` ao lado) |
| `data/` | Interface do repositório + `*.local.ts` + `*.http.ts` + dados de demonstração |
| `hooks/` | Queries e mutações do TanStack Query (com atualização otimista e "Desfazer") |
| `components/` | UI do módulo |

Domínios: `tasks`, `finance`, `habits`, `home`, `journey`, `search`, `assistant`, `profile`, `settings`, `admin`.

Estado de visão (semana ou mês, data, categoria, mês das finanças) fica na **URL**, não só em estado React.

## Rotas

### Páginas

| Rota | Conteúdo |
|---|---|
| `/` | Hub: saudação, alertas do dia, resumo da semana e atalhos dos módulos |
| `/tasks` | Semana ou mês, categorias, foco, streak |
| `/finance` | Mês, fixos a lançar, tendência, tetos de gasto, extrato |
| `/habits` | Check-ins do dia, matriz semanal e histórico |
| `/journey` | Jornada: nível, classe, missão diária, conquistas, de onde vem o XP e as regras |
| `/settings` | Perfil, backup, Open Finance, sessões e exclusão de conta |
| `/admin` | Painel do dono (404 para os demais) |
| `/login`, `/signup` | Entrada e cadastro (modo `http`; `/signup` só com `AUTH_MULTI_USER=true`) |

As páginas do app ficam no grupo `src/app/(app)/`, que monta a barra lateral, os diálogos de tarefa e a sessão de foco.

### API (`src/app/api/`)

| Prefixo | Função |
|---|---|
| `tasks/crud`, `tasks/categories` | CRUD de tarefas (inclui `restore` para desfazer) e categorias |
| `finance/crud`, `finance/categories` | CRUD de lançamentos e categorias |
| `finance/recurring` | CRUD de lançamentos fixos |
| `finance/goals` | CRUD de metas de economia |
| `finance/bank/*` | Open Finance: conexões, sincronização, contas e faturas (só o dono) |
| `habits`, `habits/checkins` | CRUD de hábitos e check-ins |
| `*/parse-voice` | Orbit AI de tarefas, finanças e hábitos |
| `profile`, `backup`, `account` | Perfil, backup JSON e exclusão da conta |
| `auth/*` | Logout, logout de todos os dispositivos, login com Google |
| `admin/users/*` | Administração de usuários (só o dono) |
| `webhooks/pluggy` | Webhook da Pluggy, autenticado por segredo |

Toda rota de dados chama `requireUser()` ou `requireOwner()` ([`src/server/auth-guard.ts`](../src/server/auth-guard.ts)) e cria os repositórios do servidor com o `userId` da sessão. Entradas são validadas com os mesmos schemas Zod do domínio.

## Autenticação

- **Quando é exigida:** em produção (`NODE_ENV=production`) sempre, inclusive com `local`; fora de produção, só no modo `http` (`isAuthRequired()` em [`src/config/auth-config.ts`](../src/config/auth-config.ts)). Sem autenticação, todas as rotas tratam o usuário como `owner`.
- **Dono:** `AUTH_EMAIL` + `AUTH_PASSWORD` (env), sempre com id `owner`, comparados em tempo constante. É o único com acesso ao `/admin` e ao Open Finance.
- **Uso pessoal ou várias contas:** `isMultiUser()` em [`src/server/signup-policy.ts`](../src/server/signup-policy.ts) lê `AUTH_MULTI_USER`. Desligado (padrão), só o dono entra: `/signup` dá 404, `authenticate()` ignora a tabela `users`, o Google recusa outros e-mails (`owner_only`) e `getSessionUserId()` derruba sessões de qualquer `sub` diferente de `owner`. O código de várias contas fica inteiro, só desativado.
- **Demais usuários (com `AUTH_MULTI_USER=true`):** cadastro em `/signup` (tabela `users`, senha com scrypt em [`src/server/passwords.ts`](../src/server/passwords.ts)). Com `SIGNUP_INVITE_CODE` definido, o cadastro exige o código.
- **Google (opcional):** OpenID Connect com PKCE em `/api/auth/google` → `/api/auth/google/callback` ([`src/server/google-oauth.ts`](../src/server/google-oauth.ts)). `state`, `nonce` e `verifier` ficam num cookie assinado de 10 minutos; o `id_token` é validado (assinatura, emissor, audiência, nonce, `email_verified`). A conta é encontrada nesta ordem:
  1. E-mail igual a `AUTH_EMAIL` → dono. No uso pessoal, qualquer outro e-mail para aqui com `owner_only`.
  2. Conta já vinculada ao `sub` do Google → essa conta.
  3. Conta com o mesmo e-mail **sem senha** → vincula o Google a ela.
  4. Conta com o mesmo e-mail **com senha** → recusa. O cadastro por senha não confirma o e-mail, então vincular entregaria a conta a quem a cadastrou.
  5. Senão cria a conta, se o cadastro estiver liberado (sem código de convite, ou vindo da tela de cadastro com o código certo).
- **Sessão:** JWT HS256 (`jose`) com audiência `orbit-session`, no cookie `httpOnly` `orbit-session`, `SameSite=Lax`, validade de 30 dias. O `sub` é o id do usuário e `sv` a versão de sessão: "Sair de todos os dispositivos" sobe a versão em `session_versions` e invalida os tokens antigos.
- **Proxy:** [`src/proxy.ts`](../src/proxy.ts) confere a assinatura do cookie em todas as rotas, menos as públicas (`/login`, `/signup`, `/api/auth/*`, `/api/webhooks/pluggy`, `manifest.webmanifest`, `sw.js`). Página sem sessão vai para `/login`; API responde 401. A versão de sessão é conferida no `requireUser()`.
- **Limites de tentativas:** login (5 por IP+e-mail e 20 por e-mail a cada 15 min), cadastro (5 por hora por IP), início do login com Google (20 por 15 min por IP) e webhook (120 por minuto por IP). Os contadores ficam na tabela `rate_limits`, compartilhados entre instâncias serverless, com fallback em memória se o banco falhar ([`src/server/rate-limit.ts`](../src/server/rate-limit.ts)).
- **No navegador:** logout, sessão expirada (401) e a abertura de `/login` ou `/signup` apagam o cache do React Query e o perfil guardado ([`src/shared/lib/client-session.ts`](../src/shared/lib/client-session.ts)).

## Banco de dados (modo `http`)

- ORM **Drizzle** + cliente **LibSQL**. Schema em [`src/server/db/schema.ts`](../src/server/db/schema.ts).
- Dev (`.env.development`): `DATABASE_URL=file:local.db`. Produção: Turso (`libsql://…`) + `DATABASE_AUTH_TOKEN`.
- **Aplicar o schema:** `pnpm db:push`. O `pnpm build` roda antes [`scripts/db-push.mjs`](../scripts/db-push.mjs), que chama `drizzle-kit push` **sem `--force`**: mudanças aditivas (tabela ou coluna nova) entram sozinhas; uma que apagaria dados faz o build falhar, para ser revisada e aplicada à mão.

### Tabelas

| Grupo | Tabelas |
|---|---|
| Tarefas | `tasks` (`repeat` guarda a regra de repetição e `checklist` as subtarefas em JSON), `task_categories` |
| Finanças | `transactions` (`recurring_id` aponta o lançamento fixo de origem), `finance_categories`, `recurring_transactions`, `savings_goals` |
| Open Finance | `bank_connections`, `bank_accounts`, `card_bills`, `dismissed_bank_transactions` |
| Hábitos | `habits`, `habit_checkins` (único por hábito e dia) |
| Conta | `users`, `profiles` (id = id do usuário), `session_versions` |
| Infra | `rate_limits` |

Tarefas, categorias, lançamentos, lançamentos fixos, metas, hábitos e check-ins têm `user_id` (default `owner`, para os dados de antes do multiusuário). Os repositórios do servidor ([`src/server/db/repositories/`](../src/server/db/repositories/)) são criados por usuário (`createServerTasksRepository(userId)` etc.) e filtram toda leitura e escrita por ele. Referências a ids de outro usuário (categoria, lançamento fixo) viram nulas, e o `restore` usa `setWhere` para não sobrescrever o registro de outra pessoa.

Dinheiro é sempre **inteiro em centavos** (`amount_cents`, `balance_cents`…). Datas de calendário são `YYYY-MM-DD` e meses `YYYY-MM`, sem fuso embutido.

## Regras de domínio

Ficam em `features/*/domain/`, sem React, com testes ao lado.

- **Tarefas atrasadas** (`task.selectors.ts`): pendentes com data anterior a hoje, nos últimos 60 dias. O hub e a tela de tarefas oferecem "Trazer para hoje" em lote, com desfazer.
- **Repetição de tarefas** (`repeat.ts`): `daily`, `weekdays`, `weekly` ou `monthly`. Ao concluir uma tarefa que repete, por qualquer caminho (checkbox, foco, Orbit AI), `useUpdateTask` cria a próxima ocorrência e tira a regra da concluída, para não duplicar ao desmarcar e marcar de novo. Concluir com atraso pula datas passadas. O mensal usa o último dia nos meses curtos. Existe também o modo antigo "Criar cópias agora" (`recurrence.ts`), que gera N tarefas de uma vez.
- **Lançamentos fixos** (`recurring.ts`): modelo com dia do mês e meses de início e fim opcional. Um fixo está pendente no mês enquanto não existe transação com aquele `recurring_id` no mês. Lançar cria a transação ligada a ele. O dia 31 cai no último dia do mês. Excluir um fixo mantém as transações já lançadas, só sem o vínculo.
- **Métricas financeiras** (`metrics.ts`): saldo, taxa de economia, ritmo do mês, tendência de 6 meses e uso dos tetos. Pagamento de fatura (`counts_in_balance = false`) aparece no extrato, mas não entra nas contas.
- **Streak de hábitos** (`habit.streak.ts`): agenda por frequência (diária, dias da semana ou meta semanal), streak estrito (qualquer dia agendado perdido zera) e status por dia para o mapa de calor.
- **Checklist** (`tasks/domain/checklist.ts`): até 50 itens `{ id, text, done }` por tarefa. No detalhe, a lista fica em estado local e é gravada em lote (400 ms depois da última mudança, ou ao fechar), para mudanças rápidas não se sobrescreverem.
- **Metas de economia** (`finance/domain/goals.ts`): alvo, guardado e prazo opcional. "No ritmo" compara o guardado com a fração do tempo passada entre a criação e o prazo; o valor mensal divide o que falta pelos meses até o prazo, contando o atual. Guardar e retirar só mudam `saved_cents` (não criam transação).
- **Extrato em CSV** (`finance/domain/csv-export.ts`): `;` como separador, vírgula decimal, data DD/MM/AAAA e BOM para o Excel; despesas negativas e textos que começam com `=`, `+`, `-` ou `@` são neutralizados.
- **Busca global** (`search/domain/search.ts`): sem acentos e caixa, todas as palavras precisam casar; título vale mais que observações e categoria. A paleta carrega os dados só quando abre.
- **Resumo da semana** (`home/domain/weekly-summary.ts`): tarefas da semana, check-ins até hoje e gastos comparados com os mesmos dias da semana anterior.
- **Jornada** (`journey/domain/`): o XP é **derivado** de tarefas, hábitos, check-ins, lançamentos, categorias e metas (`buildJourney`), sem tabela nem endpoint próprio, então funciona igual nos modos `local` e `http` e acompanha atualizações otimistas e "Desfazer". Cada ganho é um evento com id estável (`task:<id>`, `habit:<id>:<data>`, `daily:<data>`, `fin-save:<mês>`…), contado no dia local em que aconteceu. As regras ficam em `rules.ts` (a página "Como funciona" lê as mesmas constantes): depois de 10 tarefas no dia cada uma vale 20%, o foco conta até 2h por tarefa, finanças só contam meses fechados. Nível `n` pede `50·(n−1)²` XP no total (`levels.ts`); as classes são faixas de nível (`ranks.ts`). A missão de um dia só vale se não houver tarefa pendente da véspera. As conquistas (`achievements.ts`) guardam a data em que foram alcançadas. O que já foi celebrado (maior nível, classe, despertar) fica no localStorage em `orbit_journey_seen` (`celebrations.ts`), para nada repetir; o primeiro carregamento só grava o estado atual. As animações das classes ficam em `journey/effects/scenes/`, uma cena de canvas por classe sobre o kit de `effects/canvas-kit.ts`, com versão estática para `prefers-reduced-motion`.

## Orbit AI (Gemini)

- Três rotas: `/api/tasks/parse-voice`, `/api/finance/parse-voice` e `/api/habits/parse-voice`, todas montadas por `createAssistantRoute` ([`src/app/api/_lib/assistant-route.ts`](../src/app/api/_lib/assistant-route.ts)).
- Fluxo: limite por usuário → validação da entrada → prompt com os itens da tela → Gemini em modo JSON → validação tolerante da saída (`features/assistant/domain/actions.ts`) → pós-processamento determinístico (comandos em lote como "conclui as de hoje").
- Modelos: `gemini-3.1-flash-lite` por padrão e `gemini-3.5-flash-lite` primeiro em pedidos de tarefas com data relativa e lista longa. Se um modelo falhar, o outro é tentado.
- Fallback local (`features/assistant/domain/local-commands.ts`): pedidos óbvios ("move X para amanhã") são resolvidos no servidor sem IA quando o Gemini está fora ou sobrecarregado.
- Limites: 20 pedidos por minuto por rota e 300 por dia por usuário ([`src/server/assistant-limits.ts`](../src/server/assistant-limits.ts)). O dono pode zerar a cota diária de alguém no `/admin`.
- A chave `GEMINI_API_KEY` fica só no servidor. O texto e os itens da tela vão para o Google; em produção use chave paga (ver [`env-setup.md`](./env-setup.md#orbit-ai-gemini)).

## Open Finance (Pluggy / MeuPluggy)

Só no modo `http`, com `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET`, e só para o dono: as credenciais são de uma conta MeuPluggy pessoal. As tabelas bancárias não têm `user_id`, e as rotas `/api/finance/bank/*` respondem 403 para os demais usuários.

- Cliente e sincronização: [`src/server/pluggy/`](../src/server/pluggy/). Conexões em Configurações; contas e cartões aparecem no topo de Finanças.
- Importações usam `external_id` (único). Lançamentos importados que o usuário exclui entram em `dismissed_bank_transactions` e não voltam no próximo sync. Compras de cartão ainda na fatura aberta vêm com `pending`.
- Webhook `POST /api/webhooks/pluggy`: autenticado pelo cabeçalho secreto (`PLUGGY_WEBHOOK_SECRET`, comparado em tempo constante), com filtro de IP opcional, **não** por sessão.
- CLI: `pnpm pluggy webhook:list | webhook:create <url> | webhook:update <id> | webhook:delete <id>` ([`scripts/pluggy.mts`](../scripts/pluggy.mts)), sem imprimir secrets.

## Backup

- Export e import de JSON em Configurações. Formato versionado em [`features/settings/domain/backup.ts`](../src/features/settings/domain/backup.ts) (`version: 1`).
- Inclui tarefas (com checklist), categorias, lançamentos, categorias financeiras, lançamentos fixos, metas de economia, hábitos, check-ins (com notas) e perfil. Campos novos têm default, então backups antigos continuam importando.
- Modo local: grava direto no `localStorage`. Modo `http`: `POST /api/backup` substitui todos os dados do usuário numa transação, mantendo só as referências internas ao próprio backup. Os campos de importação bancária são descartados para quem não é o dono.

## Administração

`/admin` e `/api/admin/*` usam `requireOwner()`; para outros usuários a página responde 404. O painel mostra a visão geral (usuários, ativos nos últimos 7 dias, cadastros por dia, volume de dados e quais integrações estão configuradas) e permite, por usuário ou em lote: ver detalhes, encerrar sessões, zerar a cota diária da IA, exportar CSV (sem hashes nem ids do Google) e excluir contas com todos os dados. O dono nunca é excluído.

## Segurança

Resumo em [`security.md`](./security.md). Os cabeçalhos ficam em dois lugares: [`next.config.ts`](../next.config.ts) aplica HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy` (microfone liberado para a Orbit AI) a tudo, e a CSP fixa da API; as páginas recebem uma CSP com nonce por requisição, montada em [`src/config/csp.ts`](../src/config/csp.ts) e aplicada pelo proxy.

## PWA

`src/app/manifest.ts` e `public/sw.js` tornam o app instalável. O service worker (só em produção) trata apenas GET do próprio site: arquivos de `/_next/static` vêm do cache, páginas vão à rede e, sem conexão, caem em `public/offline.html` (pública, sem sessão), e a API nunca é interceptada. Os dados não ficam offline. `sw.js` é servido com `no-cache`, e subir `CACHE_VERSION` apaga os caches antigos. Dentro do app, uma faixa avisa quando a conexão cai.

## CI

Três workflows no GitHub Actions. O setup (pnpm, Node do `.nvmrc`, cache e `pnpm install --frozen-lockfile`) é a action composta [`.github/actions/setup`](../.github/actions/setup/action.yml).

**[`ci.yml`](../.github/workflows/ci.yml)**, em push na `main`, em pull requests e manualmente. Jobs em paralelo:

| Job | O que faz |
|---|---|
| **Lint** | ESLint com `--max-warnings=0` |
| **Workflows** | actionlint nos próprios workflows |
| **Typecheck** | `tsc --noEmit` |
| **Test** | Vitest com cobertura (piso em `vitest.config.mts`), tabela no resumo do job e relatório HTML como artefato |
| **Build** | `next build` com cache de `.next/cache` (sem o `db-push`) |
| **Schema** | Aplica o schema num SQLite vazio com o mesmo `scripts/db-push.mjs` do deploy e confere que a segunda aplicação não acha diferença |
| **E2E** | Playwright contra o build de produção no modo `http`, com SQLite descartável e login do dono; relatório e traces como artefato quando falha |

Um job **CI** final só passa se todos passarem: use ele como check único de branch protection.

**[`codeql.yml`](../.github/workflows/codeql.yml):** análise CodeQL (`security-extended`) do TypeScript e dos workflows, em push, PR e toda segunda.

**[`security.yml`](../.github/workflows/security.yml):** `pnpm audit --prod --audit-level=high` em push, PR e toda segunda, e o *dependency review* nos PRs (falha com dependência nova de severidade alta). Falhas transitivas se corrigem com `overrides` no `pnpm-workspace.yaml`.

**Dependabot** ([`.github/dependabot.yml`](../.github/dependabot.yml)): PRs semanais agrupados para pacotes (menores e patches juntos; major do Next à mão) e para as actions.

### E2E local

Os testes ficam em `e2e/`: `public/` roda sem sessão e `app/` com a sessão gravada por `auth.setup.ts`. O servidor sobe com `e2e.db` zerado a cada execução, na porta 3100.

```bash
pnpm e2e:build && pnpm test:e2e
```

## Deploy

1. Vercel (ou similar) com Node 20.9+.
2. Variáveis de produção: `NEXT_PUBLIC_DATA_SOURCE=http`, `AUTH_*`, `DATABASE_URL` + `DATABASE_AUTH_TOKEN` (Turso), `GEMINI_API_KEY` e, se usar, Google e Pluggy. Lista completa em [`env-setup.md`](./env-setup.md).
3. O build aplica as mudanças aditivas de schema antes do `next build`. Se falhar com aviso do `db-push`, rode `pnpm db:push` num terminal apontando para o banco certo, revise e publique de novo.
4. Nunca aponte o Turso de produção no `.env.local`: o `.env.development` já isola o dev em `file:local.db`.
