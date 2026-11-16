# Tarefas — Roteiro por dia e horário

**Criadas em**: 2026-11-13
**Atualizadas em**: 2026-11-16 — checks locais concluídos; homologação real pendente.
**Branch**: `codex/005-roteiro-dia-horario`
**Status**: 25/27 tarefas executadas. Implementação e checks locais concluídos; T026 aguarda homologação de Gabriel com duas contas e T027 depende desse resultado.

**Entradas**: [spec](spec.md), [plano](plan.md), [pesquisa](research.md), [dados](data-model.md), [interface](contracts/interface.md), [GraphQL](contracts/graphql.md) e [validação](quickstart.md).

**Organização**: preparação, fundamentos, uma fase por história e validação final. Testes previstos pela spec, pelo plano e pela constituição. Caminhos abaixo são relativos à raiz do repositório.

**Formato**: `- [ ] TNNN [P?] [USn?] ação e arquivos`. `[P]` indica trabalho em arquivos distintos que pode ocorrer em paralelo somente após suas dependências. Não autoriza executar agentes ou checks pesados em paralelo.

## Fase 1 — Preparação

**Objetivo**: confirmar o ambiente e preparar dados de teste sem recriar a infraestrutura existente.

- [X] T001 Conferir `AGENTS.md`, `.specify/memory/constitution.md`, `package.json`, `playwright.config.ts` e a documentação instalada indicada no plano; registrar ambiente, branch e precondições em `specs/005-roteiro-dia-horario/quickstart.md`, sem expor segredos ou instalar novas dependências.
- [X] T002 Preparar cenários de viagem com três dias, sugestões, confirmados, horários iguais/ausentes e orçamento em `e2e/support/fixtures.ts`; preservar fixtures existentes e garantir identificadores distintos quando o cenário cria mais de um passeio, sem ampliar as regras simuladas além dos fluxos testados.

## Fase 2 — Fundamentos compartilhados

**Objetivo**: estabelecer as regras puras usadas pelas três histórias. Concluir antes de integrar a interface.

- [X] T003 Escrever testes de calendário, ajuste da seleção, filtro e ordenação em `src/features/trips/lib/itinerary.test.ts`: período inclusivo, viagem de um dia, intervalo longo, mudança de período, bissexto, viradas de mês/ano, datas inválidas, `00:00`, `23:59`, empate por `id`, `null` ao final e array original intacto; verificar falha pela ausência do comportamento antes de implementá-lo.
- [X] T004 Implementar as funções puras em `src/features/trips/lib/itinerary.ts`, atendendo T003 e preservando os contratos: “String `YYYY-MM-DD`”, “`program` ou `suggestions`”, “Dia válido dentro da viagem; horário `HH:mm` ou `null`; identidade e autoria preservadas” e “horário crescente, `null` ao final e `id` crescente como desempate”; usar UTC somente na aritmética/labels e não materializar todos os dias do período nem mutar dados recebidos.

**Marco**: utilitários verificáveis sem React, Apollo, banco novo ou conversão de horário do passeio.

## Fase 3 — US1: Consultar a programação do dia (P1)

**Objetivo**: consultar confirmados por dia e horário, com navegação acessível e dias vazios.

**Teste independente**: abrir a viagem de três dias, consultar cada dia, conferir horários e estados vazios; repetir em 360 px, por teclado e em fusos distintos. Não depende de cadastrar ou editar passeios durante o teste.

### Testes

- [X] T005 [US1] Criar os cenários de consulta em `e2e/itinerary.spec.ts`: primeiro dia/programação, anterior/próximo e limites, seleção direta válida/inválida, dia vazio, viagem de um dia e intervalo longo, ordenação, contagens, recarga, troca de viagem, fusos distintos e viewport de 360 px; verificar a falha esperada antes de integrar os novos controles.

### Implementação

- [X] T006 [P] [US1] Criar `src/features/trips/components/itinerary-navigation.tsx` com `Input` de data, limites, anterior/próximo, “Dia N · data · dia da semana” e grupo de botões “Programação”/“Sugestões” com contagens e `aria-pressed`; manter rascunho inválido separado da seleção, validar ao concluir a edição, sincronizar por navegação e garantir alvos de 44 px e quebra de linha em 360 px, sem semântica incompleta de tabs.
- [X] T007 [P] [US1] Criar `src/features/trips/components/itinerary-day.tsx` como apresentação controlada: título focável estável, lista ordenada com `ActivityCard`, nota “Horários locais dos passeios”, grupo “Horário a definir”, estados vazios de cada visualização e callbacks por passeio; preservar permissões e ações do card, sem mutations ou cópia de regras de autorização.
- [X] T008 [US1] Integrar navegação e lista em `src/features/trips/components/itinerary.tsx` e reset por identidade em `src/features/trips/components/trip-details.tsx`: iniciar no primeiro dia/`program`, filtrar por dia/status, preservar seleção em polling/refetch, ajustar dia inválido para o novo início e reiniciar apenas ao trocar de viagem; manter os handlers existentes, o snapshot do editor e a viagem integral enviada a `TripBudget`.
- [X] T009 [P] [US1] Uniformizar o texto “Horário a definir” em `src/features/trips/components/activity-card.tsx` e identificar “Viagem inteira” em `src/features/trips/components/trip-cost-summary.tsx`, sem transformar horários ou alterar cálculos de orçamento; a nota “Horários locais dos passeios” fica sob responsabilidade da lista criada em T007.
- [X] T010 [P] [US1] Documentar navegação e lista em `src/features/trips/components/itinerary-navigation.stories.tsx` e `src/features/trips/components/itinerary-day.stories.tsx`, cobrindo primeiro/último dia, viagem de um dia, intervalo longo, horários iguais/ausentes, estados vazios e textos longos, com callbacks simulados e sem exigir Apollo.
- [X] T011 [US1] Executar os testes de T003/T005 e revisar teclado, foco de navegação, 360 px e ausência de pedidos extras ao trocar seleção; registrar resultados e limites em `specs/005-roteiro-dia-horario/quickstart.md`, incluindo execução do utilitário em `America/Sao_Paulo` e `Pacific/Auckland`.

**Marco**: consulta diária demonstrável. US1 é o primeiro incremento de validação, não a conclusão da spec nem autorização de publicação parcial.

## Fase 4 — US2: Distinguir sugestões de decisões (P1)

**Objetivo**: criar sugestões no dia selecionado e transferir passeios entre os conjuntos ao confirmar/reabrir, mantendo orçamento e seleção corretos.

**Teste independente**: usar passeios preparados nos dois estados; alternar conjuntos, criar uma sugestão em outro dia, votar, retirar voto, confirmar e reabrir. Conferir contagens, foco e orçamento global.

### Testes

- [X] T012 [US2] Acrescentar cenários em `e2e/itinerary.spec.ts` para criação com dia predefinido e outro dia válido, modo criação correto, fechar sem alterações sem pedir descarte, falha de envio com rascunho preservado, voto/retirada, confirmação/reabertura/remoção sem trocar seleção, atualização de contagens e foco quando a ação desaparece; verificar também orçamento global invariável ao navegar e atualizado apenas por mudanças reais.

### Implementação

- [X] T013 [US2] Adicionar `initialDay?: string` em `src/features/trips/components/activity-dialog.tsx` e `src/features/trips/components/activity-form.tsx`, exclusivo da criação e com fallback para `startDate`; usar a mesma data capturada nos defaults, dirty e input; preservar “`initialValues` continua exclusivo da edição” e a validação “horário `HH:mm` ou `null`”, sem introduzir um passeio fictício.
- [X] T014 [P] [US2] Ajustar `src/features/trips/components/itinerary.tsx` para capturar o dia ao abrir criação e selecionar dia salvo/`suggestions` somente após sucesso; manter seleção ao confirmar/reabrir/remover, anunciar a transferência e recuperar foco no título ativo se o controle desaparecer; conservar dados integrais no Apollo, handlers de voto, permissões e cálculos globais.
- [X] T015 [P] [US2] Ampliar `src/features/trips/components/activity-form.stories.tsx` com criação em dia diferente do início, ausência de dirty apenas por predefinição, cancelamento e falha; preservar histórias existentes de edição e validação.
- [X] T016 [US2] Adaptar `e2e/activity-dialog.spec.ts`, `e2e/trip-budget.spec.ts` e `e2e/trips.spec.ts` para selecionar dia/visualização antes de buscar sugestões e confirmados; preservar todas as verificações anteriores e acrescentar a comprovação de orçamento da viagem inteira quando faltante, sem esconder regressões em mocks permissivos.
- [X] T017 [US2] Executar os cenários de T012 e as regressões alteradas em T016, conferir persistência simulada após recarga e registrar resultados em `specs/005-roteiro-dia-horario/quickstart.md`; distinguir atualização do estado do mock de persistência no Supabase real.

**Marco**: sugestões e programação separadas sem perda dos fluxos de participação existentes.

## Fase 5 — US3: Ajustar dia e horário (P2)

**Objetivo**: reorganizar passeios com as regras atuais de votos, confirmação, concorrência e permissões.

**Teste independente**: editar sugestão e confirmado para outro dia/horário, salvar sem alteração, cancelar e simular conflito; verificar seleção, votos, orçamento, rascunho, foco e acesso.

### Testes

- [X] T018 [US3] Ampliar `e2e/edit-activity.spec.ts` e `e2e/itinerary.spec.ts` com edição para outro dia, limpeza do horário, no-op, rejeição de data inválida, organizador/autor/outro participante, perda de acesso, passeio removido, erro de rede, conflito, carregamento explícito da versão atual e polling com modal aberto; incluir mudança permitida do período, preservação do dia válido e reset do inválido, sem apagar rascunhos.

### Implementação

- [X] T019 [US3] Ajustar o fluxo de edição em `src/features/trips/components/itinerary.tsx`: manter snapshot e `expectedVersion`, usar `sameActivityValues` para distinguir no-op, selecionar dia salvo/`suggestions` apenas após edição efetiva bem-sucedida e nunca substituir o formulário pelo passeio vivo recebido em polling; preparar o destino de foco que resolve o título da visualização ativa após a nova seleção renderizar, para integração em T020; preservar validações/transações atuais e não repetir gravações automaticamente após falha ambígua.
- [X] T020 [US3] Após T019, ajustar o retorno de foco em `src/features/trips/components/activity-dialog.tsx` e conectar o destino preparado pelo orquestrador em `src/features/trips/components/itinerary.tsx`: origem se montada/habilitada, senão título da visualização ativa; manter compatibilidade com outros consumidores, confirmação de impacto/descarte, carregamento explícito e bloqueio de fechamento durante envio, sem substituir o snapshot.
- [X] T021 [P] [US3] Ampliar `src/features/trips/components/activity-dialog.stories.tsx` para edição em outro dia, origem removida e fallback de foco, preservando estados de falha, envio e conflito; não apresentar a story como prova de integração com mutations.
- [X] T022 [P] [US3] Ajustar expectativas de foco em `e2e/activity-dialog.spec.ts` e `e2e/edit-activity.spec.ts` e completar em `e2e/itinerary.spec.ts` os casos de card focado removido por atualização, foco mantido quando outro controle está ativo, descartes e ausência de dados reaparecendo após acesso negado; preservar a cobertura antiga com o novo contrato de interface.
- [X] T023 [US3] Executar os cenários de edição, conflito, polling e foco das tarefas T018/T022 e registrar resultados em `specs/005-roteiro-dia-horario/quickstart.md`, comprovando reabertura e remoção do custo confirmado após edição, restauração após reconfirmação e no-op sem efeitos.

**Marco**: três histórias integradas e verificáveis localmente; ainda depende da validação final e homologação.

## Fase 6 — Regressão e entrega verificável

- [X] T024 Executar sequencialmente os checks de `specs/005-roteiro-dia-horario/quickstart.md`: Jest, `tests/activity-editing.test.mjs`, demais testes de banco via `npm run test:db`, lint, tipos, E2E completo, builds da aplicação e Storybook; revisar visualmente teclado/360 px e registrar comandos, resultados e limitações no guia, corrigindo falhas sem enfraquecer assertions.
- [X] T025 Conferir a cobertura de FR-001–FR-016 e SC-001–SC-006 em `specs/005-roteiro-dia-horario/tasks.md` e registrar a revisão em `specs/005-roteiro-dia-horario/quickstart.md`; verificar preservação dos contratos em `src/features/trips/graphql/documents.ts`, `src/features/trips/server/trip-service.ts` e `src/lib/graphql/provider.tsx`, ausência de nova persistência e inexistência de cálculos sobre a lista filtrada; se houver lacuna, corrigi-la e repetir somente os checks afetados.
- [ ] T026 Executar a homologação real descrita em `specs/005-roteiro-dia-horario/quickstart.md` em ambiente autorizado com duas contas e dados descartáveis: persistência, atualização entre sessões, votos/orçamento após edição, permissões e retirada de acesso, redução de período e preservação de viagens existentes; registrar evidências sem tokens e manter esta tarefa pendente se faltar acesso ou comprovação real.
- [ ] T027 Atualizar `docs/mvp.md`, `docs/specs/README.md`, `specs/005-roteiro-dia-horario/spec.md`, `specs/005-roteiro-dia-horario/plan.md` e `specs/005-roteiro-dia-horario/quickstart.md` com as regras entregues e o estado comprovado, após T026; separar implementação, checks, homologação, commits, push e publicação, sem declarar ou executar deploy por inferência desta lista.

## Dependências e ordem

```text
Preparação T001–T002
        ↓
Fundamentos T003–T004
        ↓
US1 T005–T011 — consulta diária
        ↓
US2 T012–T017 — sugestões e decisões
        ↓
US3 T018–T023 — edição e consistência
        ↓
T024 → T025 → T026 → T027
```

As histórias têm cenários de aceite independentes, mas compartilham a interface e sua integração. Implementá-las na ordem acima evita alterações concorrentes em `itinerary.tsx` e nos mesmos testes. “Independente” não significa reimplementar fundações ou permitir publicação incompleta.

| Tarefa | Pré-requisitos |
| --- | --- |
| T001 | Nenhum; início da implementação autorizada |
| T002 | T001 |
| T003 | T002 |
| T004 | T003 |
| T005 | T004 |
| T006, T007, T009 | T005 |
| T008 | T006, T007, T009 |
| T010 | T006, T007 |
| T011 | T008, T010 |
| T012 | T011 |
| T013 | T012 |
| T014, T015 | T013 |
| T016 | T014, T015 |
| T017 | T016 |
| T018 | T017 |
| T019 | T018 |
| T020 | T019 |
| T021, T022 | T019, T020 |
| T023 | T021, T022 |
| T024 | T023 |
| T025 | T024 |
| T026 | T025 e ambiente real autorizado disponível |
| T027 | T026 |

Testes novos devem demonstrar a falha relevante antes da implementação; erro de infraestrutura não substitui essa evidência. T011/T017/T023 comprovam o resultado positivo de cada história. As tarefas de escrita de testes não autorizam marcá-los como aprovados antes dessa execução.

## Paralelismo possível

- **US1**: após T005, T006 (navegação), T007 (lista) e T009 (textos nos componentes existentes) editam arquivos diferentes. Após T006/T007, T010 (stories) pode acompanhar T008 (integração), respeitando T009.
- **US2**: após T013, T014 (orquestração) e T015 (stories do formulário) não compartilham arquivos. T016 espera ambas.
- **US3**: executar T019 (preparação do destino na orquestração) e depois T020 (integração com o modal), sem paralelismo entre elas. Após T020, T021 (stories) e T022 (testes de fluxo) podem ocorrer em paralelo, pois não compartilham arquivos.

Não paralelizar duas tarefas que alterem o mesmo arquivo. Executar os checks pesados sequencialmente no WSL. Não há necessidade de paralelismo para concluir esta lista.

## Cobertura dos requisitos

| Requisitos / critérios | Tarefas principais |
| --- | --- |
| FR-001, FR-002; SC-001 | T003–T008, T011, T018, T024 |
| FR-003, FR-004; SC-001, SC-002 | T003–T008, T012, T014, T017 |
| FR-005, FR-006; SC-001, SC-006 | T005–T010, T012–T017 |
| FR-007, FR-016; SC-002, SC-004 | T003–T006, T009, T011, T013, T018, T024 |
| FR-008; SC-004 | T007, T014, T018–T020, T023–T026 |
| FR-009, FR-010; SC-003 | T012–T014, T017–T023, T026 |
| FR-011, FR-012; SC-005 | T008, T009, T012, T016, T019, T023–T026 |
| FR-013, FR-014; SC-003, SC-004 | T008, T013, T014, T018–T026 |
| FR-015; SC-006 | T005–T011, T012, T014, T018–T024 |

## Estratégia de execução

1. Entregar US1 como primeiro incremento demonstrável de consulta. Manter os fluxos existentes acessíveis enquanto US2 e US3 são integradas.
2. Concluir US2 e US3 sequencialmente, conferindo cada cenário independente. Não considerar US1 isolada como conclusão do escopo aprovado.
3. Executar a regressão uma vez após a integração; repetir checks apenas quando correções ou falhas justificarem.
4. Registrar homologação real separadamente e manter pendências visíveis quando faltar evidência.
5. Criar commits por alteração coerente em Conventional Commits. Os checkpoints não autorizam push ou publicação automaticamente.

**Distribuição**: 27 tarefas — preparação 2, fundamentos 2, US1 7, US2 6, US3 6, validação final 4. Marcar conclusão somente com a execução correspondente.
