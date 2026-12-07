# Evolução do financeiro do Header

Data: 6 de dezembro de 2026. Escopo confirmado: experiência visual, organização e análise dos lançamentos; explorar assistente com IA futuramente.

## Revisão visual: Pierre + Nubank + C6

O usuário avaliou a primeira versão como excessivamente textual e pediu aproximação direta das três referências. A revisão substitui a composição anterior, mantendo cálculos, dados e contrato da API.

- **Pierre:** gráfico circular por categorias e superfícies escuras com valores em destaque. Consultadas as capturas oficiais da App Store, incluindo gráfico e detalhamento de gastos.
- **Nubank:** atalhos circulares com rótulos curtos, leitura direta do saldo e acesso por seções. Consultada a captura oficial de investimentos que mostra os atalhos da área de conta.
- **C6:** painel grafite, informação compacta e navegação por filtros. Consultadas capturas oficiais da home e do extrato.

A marca Header, seu destaque personalizável e seus temas permanecem. As referências visuais estão em `docs/finance-references` apenas como material de estudo; não são recursos do aplicativo.

O resumo agora tem um painel de saldo com entradas/contas clicáveis, quatro atalhos (Entrada, Conta, Planejar, Simular), uma linha de análise, gráfico por categoria e acesso aos planos. Não exibe parágrafos explicativos. A composição usa três áreas: Resumo, Lançamentos e Planos. Entradas e contas ficam nos filtros de Lançamentos. Explicação do saldo e simulação abrem pelo componente de diálogo existente. Fotos, links, busca, filtros, exclusão confirmada e edição permanecem acessíveis.

O gráfico soma somente contas, com três categorias e o restante agrupado em Outras. Renda e desejos não são partes desse total. O controle de privacidade oculta os valores e o desenho dos segmentos. No celular, a ordem visual é saldo → atalhos → análise → categorias → planos. O DOM acompanha essa ordem no celular, incluindo a navegação por teclado.

Verificações desta revisão: tipos, ESLint, 17 testes e renderização HTML dos estados com dados, vazio e sem renda. O resumo desses estados renderizou sem parágrafos, sem simulação aberta e sem valores NaN/Infinity. A inspeção visual e de interação continua pendente: a automação nativa reportou ausência de geometria de entrada na janela disponível. Não declarar capturas aprovadas. A prévia escura pode ser aberta em `http://127.0.0.1:5174/finance.html?theme=dark`.

As seções abaixo registram a análise funcional e a primeira entrega, anteriores a esta revisão de composição.

## Referências e limites da pesquisa

O endereço informado `pierre.finance.ai` não respondeu à consulta. A pesquisa encontrou o produto oficial em [pierre.finance](https://pierre.finance) e sua [apresentação pública](https://lp.pierre.finance/). A apresentação descreve consolidação de informações, transações categorizadas, análise em linguagem direta e agentes. A análise desta etapa usa material público; não houve acesso a uma conta autenticada do Pierre nem verificação de suas telas internas.

Adotar a sequência **entender → identificar o que merece atenção → agir**. Adaptar a apresentação de categorias e a linguagem para ajudar a decidir. Preservar a identidade, os dados e os fluxos do Header. Não copiar personagens, identidade ou promessas de automação do Pierre.

O estudo local de Mercury foi consultado como referência histórica de hierarquia tipográfica, números alinhados e distinção entre leitura e ação. A orientação `achromatic-ledger` da biblioteca taste-skill (seed 491634998) informou a densidade; a paleta, tipografia e navegação existentes do Header prevalecem. ui-ux-pro-max recomendou barras ordenadas para comparar categorias, com rótulos e valores explícitos.

## O que o Header realmente registra

O Header reúne planejamento semanal, agenda, evolução, foco e finanças pessoais. O financeiro web usa `FinanceItem`, sincronizado pela API autenticada com a conta também usada no Android nativo Java. Existem fontes de renda, contas e compras planejadas, com título, categoria, valor, observação e, nas compras, foto e link.

O esquema atual não tem competência mensal, vencimento, data da movimentação, estado pago/recebido, histórico bancário ou conexão Open Finance. Assim, o total é um **saldo previsto do planejamento**, não saldo bancário nem fluxo de caixa realizado. Exibir o mês atual não filtrava os dados; essa indicação foi retirada da nova tela web.

Problemas identificados: o resumo web usava as primeiras quatro contas como se fossem categorias; o anel não representava a distribuição; o agrupamento não reunia categorias equivalentes; faltavam busca e exploração dos números. No Android, o gráfico mistura renda, contas e desejos como partes de um mesmo total e os controles de mês não filtram os registros. Essas questões nativas ficam para a próxima etapa coordenada.

## Primeira entrega local

- Resumo com saldo previsto, entradas e contas. Ações para adicionar ambas sem sair da área.
- Análise determinística: proporção da renda comprometida, categoria com maior peso e aviso de déficit. Sem renda, a proporção fica não calculada.
- Categorias agregadas por nome, ignorando diferenças de acento, espaços e caixa. Ordenação pelo valor; abertura das contas com o filtro correspondente. O resumo mostra até cinco categorias e oferece acesso à lista completa.
- Busca por título, categoria e observação. Filtro de categorias, contagem e subtotal dos resultados.
- Simulação de compra sem gravação; o valor pode preencher um novo plano que ainda depende de título e salvamento explícito. A simulação considera renda menos contas e a compra simulada; outras compras planejadas não são descontadas nela.
- Compras futuras com total próprio e cenário de realizar todos os planos. Não entram no saldo previsto principal.
- Ocultar valores, estados vazios, confirmação de exclusão e erro preservando o lançamento.
- Layout responsivo com duas colunas no desktop e uma no celular, mantendo os temas e a identidade editorial do Header.

Arquivos principais: `components/finance.tsx`, `components/finance.css`, `lib/finance.mjs` e `lib/finance.test.mjs`. Os callbacks e o contrato da API permanecem os existentes. Não houve migração de banco, publicação, mudança no Android ou geração de APK/AAB.

## Prévia independente

Executar na pasta `header-web`:

```powershell
node node_modules/vite/bin/vite.js --config tests/preview/vite.config.mjs
```

Abrir [prévia local](http://127.0.0.1:5174/finance.html). Usa o componente real com lançamentos fictícios somente em memória; recarregar restaura os exemplos. Não lê ou grava a conta. Variações: `?empty`, `?deficit`, `?error` (erros ao salvar/excluir) e `?theme=dark`.

O exemplo soma renda de R$ 6.600,00 e contas de R$ 3.480,00, com saldo previsto de R$ 3.120,00. Os planos somam R$ 2.240,00; realizar todos deixaria R$ 880,00. Alimentação reúne dois lançamentos em R$ 940,00. Esses valores são demonstração, não dados do usuário.

## Próximas etapas propostas

1. **Paridade Android:** levar resumo, agrupamento e simulação ao aplicativo nativo; corrigir a navegação de mês que hoje não altera os dados. Validar no emulador e no aparelho antes de distribuir.
2. **Planejamento por competência:** definir tratamento dos registros atuais, datas, recorrência, vencimento e pago/recebido. Atualizar banco, API e sincronização Android/web juntos. Só então introduzir comparações mensais e fluxo de caixa.
3. **Orçamentos e objetivos:** limite por categoria, compras priorizadas e metas de reserva, com valores persistidos e critérios explícitos.
4. **Assistente com IA:** começar com leitura da própria conta e explicações apoiadas nos lançamentos. Cada resposta deve informar período e registros usados. Criar ou editar lançamentos exige prévia e confirmação. A análise determinística desta entrega não é apresentada como IA.
5. **Open Finance, se desejado:** avaliar fornecedor, custos, instituições atendidas, consentimento, revogação e reconciliação. Não implementar um botão de conexão sem essa integração real.

## Verificação e pendências

Os 17 testes de cálculos financeiros e regras do planejador passaram. Os cálculos monetários usam centavos; cobrem categorias equivalentes, ausência de renda, déficit e separação de compras planejadas. Tipos, ESLint e verificações estáticas de design foram executados. A renderização HTML do componente foi conferida com estados vazio, preenchido e sem renda. A prévia e seus módulos responderam HTTP 200.

Pendente: revisão visual e de interação no navegador, incluindo 390/768/1440 px, tema escuro, teclado e modais. A ferramenta de captura não conseguiu mostrar a janela do navegador nesta sessão e retornou outra aplicação; não há capturas finais aprovadas. A renderização HTML e as verificações estáticas não substituem essa revisão. Publicação, testes autenticados com a API e instalação Android também não fazem parte desta entrega local.
