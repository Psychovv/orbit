# Orbit

Hub pessoal de organização e finanças: tarefas, dinheiro e hábitos num lugar só, com uma assistente de IA que entende pedidos em português por texto ou voz. Funciona sem login, guardando tudo no navegador, ou com banco de dados e login: de uso pessoal (padrão) ou com várias contas. Tema claro e escuro, instalável como app (PWA), com página própria e aviso quando fica sem conexão.

## Funcionalidades

### Hub

- Saudação com o nome do perfil e atalhos para os módulos, com o status do dia de cada um.
- Faixa da **Jornada**: nível, classe, barra de XP e a missão do dia.
- Alertas do dia: tarefas atrasadas (com "Trazer para hoje" em um clique), tetos de gasto estourados ou perto do limite e hábitos pendentes.
- **Sua semana:** tarefas concluídas e tempo de foco, taxa de check-in dos hábitos e gastos comparados com os mesmos dias da semana anterior.
- **Busca global** (Ctrl/Cmd+K, `/` ou o botão do cabeçalho): tarefas, lançamentos e hábitos sem diferença de acentos, mais atalhos como "Nova tarefa", ir para um módulo e trocar o tema.

### Tarefas

- Visão da semana (segunda a domingo) e calendário mensal, com navegação, ida para uma data e arrastar e soltar entre dias.
- Categorias personalizáveis (nome, ícone e cor), prioridade, horário, observações, busca e filtro por categoria.
- **Checklist (subtarefas)** no detalhe da tarefa: marcar, renomear, reordenar e remover, com o progresso no card. Tarefas que repetem levam o checklist desmarcado para a próxima.
- **Repetição:** todo dia, dias úteis, toda semana ou todo mês. Ao concluir, a próxima já aparece no calendário. Também dá para criar várias cópias de uma vez.
- Tarefas atrasadas avisadas na tela e no hub, com "Trazer para hoje" e desfazer.
- Sessão de foco com cronômetro por tarefa e streak de dias com 100% concluído.
- Excluir, mover e trazer em lote sempre com "Desfazer".

### Finanças

- Saldo, receitas, despesas e taxa de economia do mês, com o ritmo de gasto projetado até o fim do mês.
- Tendência dos últimos 6 meses e gastos por categoria, com teto mensal e barra de progresso.
- **Lançamentos fixos** (aluguel, salário, assinaturas): o mês mostra o que falta lançar, com "Lançar" um a um ou todos e o saldo projetado. Cria em "Fixos" ou marcando "Repetir todo mês" numa transação nova.
- **Metas de economia:** valor, prazo opcional, guardar e retirar com "Desfazer", status (no ritmo, atrasada, concluída) e quanto guardar por mês para chegar no prazo.
- Extrato com filtro por tipo, busca e forma de pagamento (PIX, cartão, boleto, transferência, dinheiro), e **exportação em CSV** do que está filtrado (pronto para Excel e Google Sheets).
- **Open Finance** (MeuPluggy, só para o dono no modo `http`): importa lançamentos, saldos e limites dos bancos, por sincronização manual ou webhook. Pagamento de fatura aparece no extrato sem contar duas vezes no saldo.

### Hábitos

- Check-in diário de sim/não ou com meta numérica (ex.: 2.000 ml de água), com uma **nota do dia** ("como foi hoje?") que continua mesmo ao desmarcar.
- Frequência diária, em dias da semana ou meta semanal, organizada por período do dia.
- Streak estrito, matriz da semana e mapa de calor no estilo GitHub em cada hábito.

### Jornada

- **XP e níveis** a partir do que você já faz: tarefas (pela prioridade, com bônus do checklist e do foco), check-ins de hábito (com bônus de sequência e da meta semanal), missão diária e finanças (mês fechado guardando 10% ou mais, tetos respeitados, meta de economia concluída). Nada é gravado à parte: o XP sai do histórico, então desfazer algo tira o XP que ele deu.
- **Oito classes cósmicas**, de Poeira Estelar a Quasar, cada uma com a própria animação de ascensão em canvas (a lua passa de nova a cheia, a estrela se acende, a supernova explode, o quasar engole as classes anteriores). As alcançadas podem ser revistas na página; em desenvolvimento, todas.
- **Missão diária:** concluir as tarefas do dia e os hábitos agendados vale +50 XP. Tarefa de ontem pendente é a penalidade: bloqueia o bônus até ser concluída ou trazida para hoje.
- 18 **conquistas** (centena de tarefas, 30 dias seguidos de um hábito, semana perfeita, madrugador, mês no azul…), atividade recente, de onde vem o XP e recordes.
- Aviso de XP ganho no rodapé, "subiu de nível" e ascensão de classe, que esperam o quasar de "dia completo" terminar. O nível aparece no cabeçalho e na barra lateral.

### Orbit AI

- Pedidos por texto ou voz nos três módulos: "comprar leite amanhã de manhã", "academia toda segunda", "gastei 45 no mercado no cartão", "conclui as tarefas de hoje", "o que falta hoje?".
- Cria, edita, conclui e exclui itens, com revisão antes de aplicar mudanças em lote.
- Usa o Google Gemini, com respostas locais para pedidos simples quando a IA não responde. Limite de 20 pedidos por minuto e 300 por dia por usuário.

### Clawd

- Mascote em pixel art que passeia pela parte de baixo da tela, evitando a barra lateral. Liga e desliga em Configurações › Aparência (vem ligado; a escolha fica neste navegador).
- Anda, pula, olha em volta, investiga com a lupa, programa numa mesinha com código rolando na tela, observa estrelas no telescópio, toma café, lê, dança, acena e dorme. Os olhos seguem o cursor.
- **Lanche de estrela:** escolhe uma estrela do fundo, sobe no card mais perto dela, puxa a estrela com uma inspirada, mastiga, fica brilhando e depois cospe ela de volta no céu.
- Também malha (agachamento de faixa na cabeça), faz malabarismo com planetas, sobe de balão até estourar, medita levitando, boceja, risca a prancheta, tira cara ou coroa e rega uma plantinha que cresce. Em Tarefas, Finanças, Hábitos e Jornada, as ações que combinam com o módulo aparecem mais.
- De vez em quando pula para cima dos cards do hub, das Tarefas (colunas da semana, tarefas, calendário, progresso) e das Configurações: anda, lê ou cochila lá em cima, pula para outro card ou volta para o chão. Se o card sair da tela, ele cai.
- Clique para um carinho; arraste para pegá-lo no colo e solte para ele cair (solto sobre um card, ele fica lá em cima). Comenta a página aberta, comemora o XP ganho e o "dia completo", dorme depois de 1min30 sem uso e acorda quando você volta.
- Com "reduzir movimento" no sistema, fica no lugar: sem passeios, pulos nem dança.

### Conta e dados

- **Uso pessoal (padrão) no modo `http`:** só o dono entra, pelas variáveis `AUTH_EMAIL`/`AUTH_PASSWORD` ou pelo Google com o mesmo e-mail. Sem cadastro.
- **Várias contas** com `AUTH_MULTI_USER=true`, para quem sobe o próprio Orbit e quer abrir para outras pessoas: cadastro em `/signup` (com código de convite opcional), login por e-mail e senha ou Google, e cada pessoa vê só os próprios dados.
- Perfil (nome, foto e bio) compartilhado entre o hub e Configurações.
- Backup JSON completo (exportar e importar), sair de todos os dispositivos e excluir a conta com todos os dados.
- No modo local: dados de demonstração e migração automática do formato antigo (`*_v1`).

### Administração

- Painel `/admin`, só para o dono: visão geral de uso, detalhes por usuário, encerrar sessões, zerar a cota da IA, exportar CSV e excluir contas.

## Modos de dados

| `NEXT_PUBLIC_DATA_SOURCE` | Comportamento |
|---|---|
| `local` (padrão se omitido) | Dados no `localStorage` do navegador. Sem login em desenvolvimento. |
| `http` | API + SQLite (dev) ou Turso (produção), com login. O `.env.development` do repositório já usa este modo. |

Em produção o login é sempre exigido, qualquer que seja o modo.

## Como executar

Requisitos: Node.js 20.9 ou mais recente (o CI usa 22) e pnpm 10.33.4 (versão fixada no `package.json`).

```bash
corepack enable
```

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

No `.env.local`, preencha `AUTH_EMAIL` e `AUTH_PASSWORD` (o `pnpm dev` sobe no modo `http` com `local.db`) e, para a Orbit AI, `GEMINI_API_KEY`. Para rodar sem login nem banco, use `NEXT_PUBLIC_DATA_SOURCE=local`. Guia completo em [`documents/env-setup.md`](documents/env-setup.md). Reinicie o servidor depois de mudar variáveis.

```bash
pnpm db:push
```

```bash
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000).

### Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento (Turbopack) |
| `pnpm build` | Aplica o schema (`drizzle-kit push` sem `--force`) e gera o build de produção |
| `pnpm start` | Sobe o build de produção |
| `pnpm db:push` | Aplica o schema no banco de `DATABASE_URL` |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | ESLint, TypeScript e Vitest |
| `pnpm test:coverage` | Vitest com relatório de cobertura em `coverage/` |
| `pnpm e2e:build` / `pnpm test:e2e` | Build no modo `http` e testes E2E com Playwright |
| `pnpm build:app` | Só o `next build`, sem aplicar o schema |
| `pnpm pluggy <comando>` | Administra os webhooks da Pluggy (`webhook:list`, `webhook:create <url>`, `webhook:update <id>`, `webhook:delete <id>`) |

Se o `pnpm build` falhar com aviso do `db-push`, a mudança de schema apagaria dados: revise e rode `pnpm db:push` à mão no banco certo.

## Estrutura

```
src/
  app/        rotas, layouts, providers e Route Handlers (/api)
  features/   tasks, finance, habits, home, journey, search, assistant, profile, settings, admin
  shared/     UI, efeitos visuais e utilitários
  server/     auth, banco (Drizzle), Pluggy, rate limit
  config/     fonte de dados, auth e CSP
  proxy.ts    guarda de sessão e CSP por requisição
```

Cada módulo separa regras puras (`domain/`), persistência local e HTTP (`data/`), hooks do TanStack Query (`hooks/`) e UI (`components/`). Detalhes em [`documents/architecture.md`](documents/architecture.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [`documents/architecture.md`](documents/architecture.md) | Camadas, rotas, autenticação, banco, regras de domínio, Orbit AI, Pluggy, backup, admin, CI e deploy |
| [`documents/env-setup.md`](documents/env-setup.md) | Todas as variáveis de ambiente e cenários (local, dev, produção) |
| [`documents/security.md`](documents/security.md) | Proteções do app, checklist de produção e riscos aceitos |
| [`.env.example`](.env.example) | Modelo comentado das variáveis |

## Tecnologias

- [Next.js](https://nextjs.org/) 16 (App Router, Turbopack) e React 19
- [TypeScript](https://www.typescriptlang.org/) e [Zod](https://zod.dev/) 4
- [Tailwind CSS](https://tailwindcss.com/) 4, [Motion](https://motion.dev/), [Lucide](https://lucide.dev/), [next-themes](https://github.com/pacocoursey/next-themes) e [dnd kit](https://dndkit.com/)
- [TanStack Query](https://tanstack.com/query) 5
- [Drizzle](https://orm.drizzle.team/) + LibSQL / [Turso](https://turso.tech/)
- [jose](https://github.com/panva/jose) para os JWTs de sessão
- [Google Gemini](https://aistudio.google.com/) para a Orbit AI
- [Pluggy](https://pluggy.ai/) / MeuPluggy para o Open Finance
- [Vitest](https://vitest.dev/) e [Playwright](https://playwright.dev/) para testes

## Qualidade

```bash
pnpm lint
```

```bash
pnpm typecheck
```

```bash
pnpm test
```

```bash
pnpm e2e:build && pnpm test:e2e
```

O CI no GitHub Actions roda lint, typecheck, testes com cobertura, build, validação do schema e E2E com Playwright a cada push na `main` e em pull requests, além de CodeQL, auditoria de dependências e Dependabot. Detalhes em [`documents/architecture.md`](documents/architecture.md#ci).
