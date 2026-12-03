# Segurança

O Orbit guarda dados pessoais e financeiros. Este guia resume o que o código já protege e o que depende de quem publica o app.

## O que o código já faz

| Área | Proteção |
|---|---|
| Isolamento | Toda consulta de tarefas, lançamentos, lançamentos fixos, hábitos, categorias, perfil e backup filtra pelo `userId` da sessão. Ids de outro usuário (categoria, lançamento fixo, `restore`) são ignorados. |
| Login obrigatório | Em produção o proxy exige sessão em todas as rotas não públicas, mesmo com `NEXT_PUBLIC_DATA_SOURCE=local`. Sem `AUTH_SECRET` de 32+ bytes ninguém entra. |
| Sessão | JWT HS256 em cookie `httpOnly` + `SameSite=Lax`, 30 dias. "Sair de todos os dispositivos" invalida tokens antigos (`session_versions`). |
| Senhas | scrypt com salt; login com e-mail inexistente leva o mesmo tempo. Limite de 5 tentativas por IP+e-mail e 20 por e-mail a cada 15 min, num contador no banco compartilhado entre instâncias. |
| Google | OIDC com PKCE, `state` e `nonce`; só e-mail verificado. Conta com senha não é vinculada automaticamente. |
| Admin e banco | `/admin` e as rotas de Open Finance são só do dono (a página responde 404 para os demais). Webhook da Pluggy autenticado por segredo em tempo constante, com filtro de IP opcional. |
| Orbit AI | Chave só no servidor. 20 pedidos por minuto e 300 por dia por usuário, contados por conta (trocar de IP não renova). Entrada e saída do modelo validadas com Zod. |
| Validação | Toda rota valida o corpo com os schemas Zod do domínio, com teto de tamanho em textos, ids, cores e ícones. Zod roda sem `eval` no navegador, compatível com a CSP. |
| Navegador | Logout, sessão expirada (401) e a tela de login apagam os dados em cache da aba e do `localStorage`. Página restaurada do Voltar recarrega. |
| Cabeçalhos | CSP com nonce por requisição, sem `'unsafe-inline'` em scripts (`src/config/csp.ts`, `src/proxy.ts`). HSTS, `frame-ancestors 'none'`, `nosniff`. |
| CSRF | Cookie `SameSite=Lax` + rotas que mudam dados só aceitam POST/PUT/PATCH/DELETE. |
| Schema | O build aplica o schema sem `--force`: uma mudança que apagaria dados para o deploy em vez de rodar sozinha. |

## Checklist de produção

- [ ] `AUTH_SECRET` aleatório com pelo menos 32 bytes (`openssl rand -base64 32`). Trocar o valor derruba todas as sessões.
- [ ] `AUTH_PASSWORD` do dono longa e única: a conta do dono é admin e vê os dados bancários.
- [ ] Se `AUTH_EMAIL` for uma conta Google, ative a verificação em duas etapas nela: quem entra nessa conta Google entra como dono.
- [ ] `AUTH_MULTI_USER` vazio, a menos que o Orbit precise mesmo de outras contas. O código é aberto, então um cadastro aberto deixa qualquer pessoa criar conta no seu servidor.
- [ ] Com `AUTH_MULTI_USER=true`, `SIGNUP_INVITE_CODE` definido se o cadastro não deve ser aberto a qualquer pessoa.
- [ ] `GEMINI_API_KEY` com faturamento ativado (camada paga). Na gratuita, o Google pode usar os pedidos, que incluem dados financeiros, para melhorar os produtos dele.
- [ ] `PLUGGY_WEBHOOK_SECRET` com 32+ caracteres, diferente em dev e produção. Opcional: `PLUGGY_WEBHOOK_ALLOWED_IPS`.
- [ ] Nunca apontar o `.env.local` para o banco de produção.

## Riscos aceitos

- **Cadastro revela e-mails já usados** (só com `AUTH_MULTI_USER=true`). A tela responde "E-mail já cadastrado". Esconder isso exigiria confirmação por e-mail, que o app não tem. O limite de 5 cadastros por hora por IP reduz a enumeração.
- **Limites por IP confiam no `x-forwarded-for`.** Na Vercel esse cabeçalho é definido pela plataforma. Atrás de outro proxy, configure-o para sobrescrever o cabeçalho do cliente.
- **Sessão de 30 dias sem expiração por inatividade.** Em computador compartilhado, use "Sair".
- **Dados enviados ao Google pela Orbit AI.** O texto do pedido e os itens da tela saem para a API do Gemini. A janela da IA avisa isso, e a chave paga evita o uso para treino.
- **O backup não é criptografado.** O JSON de backup traz todos os dados em texto claro; guarde-o como guardaria um extrato.

Arquitetura completa (auth, banco, rotas): [`architecture.md`](./architecture.md). Variáveis: [`env-setup.md`](./env-setup.md).
