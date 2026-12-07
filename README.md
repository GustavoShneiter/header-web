# Header

Organizador pessoal em Next.js/Vinext com navegação liquid glass, planejamento semanal, calendário, hábitos, desafios, finanças, Pomodoro e personalização.

## Plataforma

- Hospedagem e deploy: Vercel
- Banco relacional: Neon Postgres conectado pelo Vercel Marketplace
- Autenticação: Better Auth com usuários e sessões no Neon
- Imagens financeiras: Vercel Blob

O navegador nunca recebe a senha do banco. Todas as leituras e gravações passam por rotas autenticadas em `/api` e o `owner_id` é definido no servidor.

## Configuração local

1. Conecte o checkout ao projeto `header-web` da Vercel.
2. Execute `vercel env pull .env.local --yes`.
3. Confirme que `.env.local` contém `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` e a configuração do Blob.
4. Instale dependências com `npm ci`.
5. Aplique as tabelas do Better Auth e depois `npm run db:workspace`.
6. Inicie com `npm run dev`; o endereço local padrão é `http://localhost:2000`.

`.env.local` é ignorado pelo Git. Nunca coloque segredos em variáveis `NEXT_PUBLIC_*`.

## Verificação

- Tipos: `npx tsc --noEmit`
- Regras do planejador: `node --test lib/planner.test.mjs`
- Build: `npm run build`
- Fluxo completo: cadastro → sessão → criação de item → atualização do Neon → recarregamento da interface

O esquema dos dados do aplicativo está em `db/neon.sql`. O script `npm run db:workspace` usa `DATABASE_URL` do arquivo local e aplica esse esquema de forma idempotente.

## Modern design e temas da conta

Perfil → Seus temas permite baixar e aplicar Modern design, com seis áreas conectadas aos dados reais da conta. Header original permanece disponível. Verde neon é uma sétima cor e funciona com ambos os visuais.

Preferências são mescladas por campo em `/api/profile`, com autenticação da sessão e biblioteca aditiva de temas. Outros dispositivos recebem a escolha no carregamento, ao voltar à janela e na atualização periódica de 30 segundos. Android requer versão 2.10.0 ou superior.

O planejamento mostra apenas o dia selecionado, inclusive no computador, organizado em manhã, tarde e noite. A faixa superior troca o dia, o progresso considera apenas esse dia e Hoje retorna à data atual.

Validação: `node --test lib/planner.test.mjs lib/finance.test.mjs lib/profile-preferences.test.mjs` e `npx tsc --noEmit`. Contrato e limites de sincronização em [Temas da conta](docs/TEMAS-DA-CONTA.md).

## Correção de planejamento por data · 2.9.2

As tarefas agora possuem `scheduled_date`. A interface filtra pela data selecionada, e movimentações preservam a hierarquia e atualizam todo o grupo. O editor mostra a data real e a tarefa mãe com a data dela; os seletores são nativos para maior estabilidade no celular.

Aplicar `db/neon.sql` no banco correto antes da publicação e novamente ao terminar a troca de versão para preencher eventuais registros gravados pela API antiga durante a implantação. O preenchimento ocorre apenas nos registros sem data e preserva todos os IDs e conteúdos. Atribui os registros antigos à semana atual de São Paulo uma única vez. Não apagar tarefas para limpar semanas.

Android 2.9.2 deve ser usado junto com esta API para sincronizar as datas entre dispositivos. Sem atualizar o backend, datas continuam disponíveis localmente no APK, mas a versão anterior da API não as persiste.

Verificações: `node --test lib/planner.test.mjs`, `npx tsc --noEmit`. O servidor isolado de interface aceita `PLANNER_QA=1`; usa memória e não acessa o banco real.

A publicação na Vercel executa `scripts/build-vercel.mjs`: compila a aplicação e, após sucesso, aplica a migração de datas em transação. A primeira leitura também fixa datas de registros legados gravados durante a troca de versão.
