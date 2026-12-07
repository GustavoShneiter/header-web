# Temas da conta — Modern design

Implementação de 7 de dezembro de 2026. A web é publicada pela integração Vercel do repositório; o Android 2.10.0 é distribuído nos Releases do GitHub. O APK já instalado não recebe novos componentes nativos apenas pela preferência da conta.

## Experiência

Perfil e personalização → Seus temas → Modern design → Baixar → Aplicar tema. Header original continua disponível para voltar ao visual anterior. O verde neon (`#a3ff12`) é uma sétima cor, independente do tema; também funciona no visual original. Claro, escuro e sistema continuam opções separadas.

Modern design usa as atividades reais da conta nas seis áreas: início, semana, agenda, evolução, finanças e foco. Os exemplos pertencem exclusivamente às prévias. Editores, hierarquia de tarefas, arquivamento, histórico, anexos financeiros e Pomodoro usam os mecanismos existentes. No Android, início e finanças têm composição própria; as demais áreas preservam seus controles nativos com os tokens e a tipografia do tema.

## Sincronização

- `GET/PATCH /api/profile` identifica o usuário pela sessão autenticada. O corpo não escolhe a conta.
- `designTheme`, `installedThemes`, `accent` e aparência ficam no JSON de preferências existente, sem migração de banco.
- Cada dispositivo envia somente os campos alterados explicitamente. A mesclagem ocorre atomicamente no Postgres; bibliotecas de temas são unidas, não substituídas. Campos desconhecidos de versões futuras são preservados.
- A web consulta as preferências no carregamento, ao voltar à janela e a cada 30 segundos. Outras abas recebem aviso por BroadcastChannel. Dispositivos diferentes recebem a escolha na próxima consulta enquanto conectados.
- O Android consulta em primeiro plano e ao sincronizar. Alterações offline permanecem em uma fila local vinculada à conta; respostas antigas não apagam edições feitas durante uma requisição. A primeira consulta não envia preferências padrão por cima das remotas.
- Uma edição de perfil em andamento protege seu rascunho. Alterações de outros dispositivos são mescladas ao salvar ou recebidas após fechar o editor.

## Pacote e compatibilidade

Pacote de origem própria em `/themes/modern-design/v1/`, com manifesto versionado, Manrope e licença OFL. A web prepara módulo, estilos e fonte antes de aplicar. Falha de rede mostra recuperação e mantém acesso pelo visual original. O cache de recursos não equivale a suporte offline de toda a aplicação.

O Android inclui o renderizador e uma fonte de reserva. A cópia privada da fonte é validada por SHA-256 antes de instalar. Não baixa código executável nem aceita URLs de pacotes vindas da conta. Uma versão antiga do aplicativo continua precisando ser atualizada para entender `modern-design` e `neon`.

## Verificação realizada

- TypeScript sem erros; ESLint sem erros nos componentes alterados (avisos preexistentes no Workspace).
- 21 testes Node de preferências, planejamento e finanças.
- Consulta SQL compartilhada com a API executada em Postgres WASM local: tabela temporária isolada, mesclagem, biblioteca aditiva, preservação de campos e separação entre contas. Nenhuma conta de produção acessada. A conexão real não foi testada nesta execução porque `DATABASE_URL` não está configurada localmente.
- 15 verificações JVM da sincronização de preferências Android: primeira leitura, fila offline, alterações durante requisição, identificadores e campos preservados.
- Android: assembleDebug e lintDebug concluídos em diretório temporário; APK 2.10.0 preparado para distribuição.
- Navegador: download, aplicação, neon, claro/escuro, abertura em segunda sessão e composição web de celular. Android em aparelho/emulador e sincronização entre aparelhos reais ainda precisam de validação após distribuição.

Prévia local com dados fictícios: `http://127.0.0.1:5175/theme-preview.html`. Ela usa a interface real e um servidor de teste em memória, sem acessar a conta do usuário. Só é habilitada por `THEME_QA=1` no Vite de prévias; não integra as rotas de produção.

Teste SQL isolado: `node scripts/verify-profile-storage.mjs`, usando `DATABASE_URL` ou `PGLITE_MODULE` apontando para uma instalação local do PGlite. O script verifica o namespace temporário antes de executar a consulta compartilhada e desfaz a transação ao terminar.
