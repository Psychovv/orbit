# Configuração de ambiente

Variáveis do Orbit: o que cada uma faz, onde colocar e como montar os modos **local** e **http**.

Arquivos relevantes:

| Arquivo | Commitado? | Papel |
|---|---|---|
| `.env.example` | Sim | Modelo sem secrets |
| `.env.development` | Sim | Defaults de `pnpm dev` (modo http + SQLite local) |
| `.env.local` | **Não** | Secrets da sua máquina (Gemini, Auth, Pluggy, …) |
| Vercel / host | — | Secrets de **produção** |

Nunca commit secrets. `.env*` está no `.gitignore`, com exceção de `.env.example` e `.env.development`.

## Começo rápido

```bash
cp .env.example .env.local
# edite .env.local — no mínimo GEMINI_API_KEY se quiser a Orbit AI
pnpm install
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000). Reinicie o `pnpm dev` depois de mudar qualquer variável.

Com o `.env.development` do repositório, o `pnpm dev` já sobe em modo **`http`** com `DATABASE_URL=file:local.db`. Para forçar só `localStorage`, defina no `.env.local`:

```env
NEXT_PUBLIC_DATA_SOURCE=local
```

(`NEXT_PUBLIC_*` é embutida no bundle do cliente; mude e reinicie o servidor.)

---

## Variáveis

### Fonte de dados

| Variável | Obrigatória | Descrição |
|---|---|---|
| `NEXT_PUBLIC_DATA_SOURCE` | Não | `local` ou `http`. Omitida → `local`. Em `.env.development` já vem `http`. |

### Orbit AI (Gemini)

| Variável | Obrigatória | Descrição |
|---|---|---|
| `GEMINI_API_KEY` | Para a IA | Chave do [Google AI Studio](https://aistudio.google.com/app/apikey). Sem ela o app abre; pedidos de voz/texto da IA falham (há fallback local para frases simples). |

1. Crie uma API key no AI Studio (começa com `AIza…`).
2. No `.env.local`:

```env
GEMINI_API_KEY="AIza..."
```

> **Privacidade:** cada pedido envia ao Google o texto digitado e os itens da tela (títulos de tarefas, nomes de hábitos, descrições e valores de lançamentos). Na camada **gratuita** da API, o Google pode usar esse conteúdo para melhorar os produtos dele, inclusive com revisão humana. Em produção, com dados de outras pessoas, use uma chave com **faturamento ativado** (camada paga), em que os dados não são usados para treino. O app avisa isso na janela da Orbit AI.

### Autenticação (modo `http`)

| Variável | Obrigatória no `http` | Descrição |
|---|---|---|
| `AUTH_SECRET` | Sim (prod) | Segredo HMAC do JWT, com pelo menos 32 bytes. Gere com `openssl rand -base64 32`. |
| `AUTH_EMAIL` | Sim | E-mail do dono (usuário `owner`). |
| `AUTH_PASSWORD` | Sim | Senha do dono. |
| `AUTH_MULTI_USER` | Não | `true` libera várias contas. Vazio (padrão): uso pessoal, só o dono entra. |
| `SIGNUP_INVITE_CODE` | Não | Só com `AUTH_MULTI_USER=true`. Se definido, `/signup` exige esse código; sem ele, qualquer pessoa pode criar conta. |
| `GOOGLE_CLIENT_ID` | Para login com Google | Client ID OAuth (tipo "Aplicativo da Web") do Google Cloud. |
| `GOOGLE_CLIENT_SECRET` | Para login com Google | Client secret do mesmo cliente OAuth. |

**Uso pessoal (padrão).** Só o dono entra, pelas variáveis acima ou pelo Google com o mesmo e-mail. `/signup` responde 404, o link "Criar conta" some, e contas da tabela `users` (inclusive sessões já abertas) são recusadas. Os dados dessas contas continuam no banco; apague-as em `/admin` se quiser.

**Várias contas (`AUTH_MULTI_USER=true`).** Para quem sobe o próprio Orbit e quer abrir para outras pessoas: os demais usuários se cadastram em `/signup` (ou pelo Google) e ficam na tabela `users`, cada um vendo só os próprios dados. Use junto com `SIGNUP_INVITE_CODE` para não deixar o cadastro aberto a qualquer pessoa. Sem `AUTH_EMAIL` / `AUTH_PASSWORD`, só os usuários cadastrados conseguem entrar.

- **Produção:** o login é sempre exigido (mesmo com `NEXT_PUBLIC_DATA_SOURCE=local`), e sem `AUTH_SECRET` válido (32+ bytes) ninguém consegue entrar: o app recusa usar um segredo padrão.
- **Desenvolvimento:** sem `AUTH_SECRET`, o app usa um segredo fixo de desenvolvimento, só para rodar na sua máquina.
- Trocar o `AUTH_SECRET` derruba todas as sessões abertas.

### Banco (modo `http`)

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | Sim no `http` | Dev: `file:local.db`. Prod: URL Turso `libsql://…`. |
| `DATABASE_AUTH_TOKEN` | Turso | Token do banco remoto. Não use no arquivo local de SQLite. |

Aplicar schema:

```bash
pnpm db:push
```

O `pnpm build` também aplica o schema antes do build Next, por `scripts/db-push.mjs`, **sem `--force`**: tabelas e colunas novas entram sozinhas; uma mudança que apagaria dados faz o build falhar, e aí você revisa e roda `pnpm db:push` à mão num terminal apontando para o banco certo.

**Atenção:** não coloque o Turso de produção no `.env.local`. O `.env.development` já isola o dev em `file:local.db`.

### Login com Google (opcional, modo `http`)

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie (ou escolha) um projeto e configure a **tela de consentimento OAuth** (tipo Externo; escopos `openid` e `email`).
2. Crie uma credencial **ID do cliente OAuth** → **Aplicativo da Web**.
3. Em **URIs de redirecionamento autorizados**, adicione um por domínio:
   - `https://SEU-DOMINIO/api/auth/google/callback`
   - `http://localhost:3000/api/auth/google/callback` (dev)
4. Copie o client ID e o secret para `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.

Sem essas duas variáveis o botão "Continuar com Google" não aparece. No uso pessoal, só a primeira regra vale: qualquer outro e-mail é recusado. Com `AUTH_MULTI_USER=true`:

- E-mail do Google igual a `AUTH_EMAIL` → entra como dono. Ative a verificação em duas etapas nessa conta Google.
- Conta já vinculada a esse Google → entra nela.
- Conta com o mesmo e-mail criada pelo Google (sem senha) → vincula e entra.
- Conta com o mesmo e-mail criada com senha → **não vincula**; a pessoa entra com a senha. O cadastro por senha não confirma o e-mail, então vincular entregaria a conta a quem a cadastrou.
- E-mail novo → cria a conta. Com `SIGNUP_INVITE_CODE` definido, só pela tela de cadastro com o código.

Previews da Vercel têm domínio próprio; o Google só aceita URIs cadastrados, então o login com Google funciona nos domínios que você adicionar.

### Pluggy / MeuPluggy (opcional, modo `http`)

Só o dono (login por `AUTH_EMAIL`) usa o Open Finance: as credenciais são de uma conta MeuPluggy pessoal. Os outros usuários recebem 403 nas rotas `/api/finance/bank/*`.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PLUGGY_CLIENT_ID` | Para Open Finance | Client ID da aplicação Pluggy. |
| `PLUGGY_CLIENT_SECRET` | Para Open Finance | Client secret (só servidor). |
| `PLUGGY_WEBHOOK_SECRET` | Para webhooks | Header compartilhado; mín. 32 chars (`openssl rand -hex 32`). Use valores **diferentes** em dev e prod. |
| `PLUGGY_WEBHOOK_ALLOWED_IPS` | Não | Lista opcional de IPs permitidos (separados por vírgula). Vazia = aceita de qualquer IP que tenha o segredo. |

Admin de webhooks (lê `.env.local` via `--env-file`):

```bash
pnpm pluggy webhook:list
pnpm pluggy webhook:create https://seu-dominio/api/webhooks/pluggy
pnpm pluggy webhook:update <webhookId>   # reenvia o segredo atual
pnpm pluggy webhook:delete <webhookId>
```

A URL do webhook precisa ser HTTPS e terminar em `/api/webhooks/pluggy`.

---

## Cenários

### Só front local (sem login, sem SQLite)

```env
NEXT_PUBLIC_DATA_SOURCE=local
GEMINI_API_KEY="..."   # opcional
```

### Dev “nuvem” na máquina (padrão do repo)

Já coberto por `.env.development` + secrets no `.env.local`:

```env
# .env.local
GEMINI_API_KEY="..."
AUTH_SECRET="..."
AUTH_EMAIL="voce@email.com"
AUTH_PASSWORD="..."
# Pluggy opcional
```

### Produção (Vercel)

Defina no painel do projeto (não no git):

```env
NEXT_PUBLIC_DATA_SOURCE=http
GEMINI_API_KEY=...
AUTH_SECRET=...
AUTH_EMAIL=...
AUTH_PASSWORD=...
# AUTH_MULTI_USER=true   # opcional: várias contas (padrão: só o dono)
# SIGNUP_INVITE_CODE=... # com várias contas: fecha o cadastro com um código
GOOGLE_CLIENT_ID=...     # opcional: login com Google
GOOGLE_CLIENT_SECRET=...
DATABASE_URL=libsql://orbit-....turso.io
DATABASE_AUTH_TOKEN=...
# Pluggy opcional
PLUGGY_CLIENT_ID=...
PLUGGY_CLIENT_SECRET=...
PLUGGY_WEBHOOK_SECRET=...
```

Turso (resumo):

```bash
# CLI: https://docs.turso.tech/
turso auth login
turso db create orbit
turso db show orbit --url
turso db tokens create orbit
```

---

## Checklist rápido

- [ ] `.env.local` existe e não está no git
- [ ] `GEMINI_API_KEY` se for usar a IA
- [ ] Modo `http`: `AUTH_*` + `DATABASE_URL` (e token se Turso)
- [ ] Produção: `AUTH_SECRET` com 32+ bytes e `GEMINI_API_KEY` com faturamento ativado
- [ ] Pluggy: client id/secret; webhook secret distinto por ambiente
- [ ] Servidor reiniciado após editar env
- [ ] Produção: variáveis só no host, Turso de prod fora do laptop

Arquitetura (camadas, auth, schema, Pluggy): [`architecture.md`](./architecture.md). Segurança e checklist de produção: [`security.md`](./security.md).
