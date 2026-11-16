# Plano técnico — Roteiro por dia e horário

**Branch**: `codex/005-roteiro-dia-horario` | **Data**: 2026-11-13 | **Spec**: [005](spec.md)

**Status**: implementação e checks locais concluídos em 2026-11-16; homologação com Supabase real pendente. Progresso e evidências em [tasks.md](tasks.md) e [quickstart.md](quickstart.md). T027 aguarda T026 para fechamento da documentação do produto.

## Resumo

Evoluir a seção `Itinerary` do detalhe da viagem com seleção de dia e visualizações “Programação” e “Sugestões”. Reaproveitar os passeios, modais e operações existentes. Filtrar apenas a lista apresentada, preservando o conjunto completo para orçamento e controle de edição.

A entrega é de interface e lógica de apresentação: sem nova rota, dependência, store global, operação GraphQL ou migração. As regras de autorização e reinício de votação permanecem no serviço e no banco atuais.

## Contexto técnico

| Aspecto | Base e decisão |
| --- | --- |
| Linguagem e ambiente | TypeScript 5; Node 24 no WSL; aplicação web Next.js App Router |
| Dependências declaradas | Next `^16.4.3`, React `19.2.8`, Apollo `^4.3.5`, Base UI `^1.8.0`, Zod `^4.6.5`; manter o lockfile e a stack atuais |
| Interface | Tailwind, wrappers shadcn/Base UI existentes, Lucide; `Input` de data e `Button`, sem biblioteca de calendário |
| Dados | Supabase/PostgreSQL existentes; GraphQL Yoga entrega `TripDetail` completo; nenhuma mudança persistida nesta feature |
| Estado | Apollo para dados remotos; `useState` local para dia, visualização e snapshot do modal |
| Testes | Jest em ambiente Node para funções puras; Playwright desktop/mobile; Storybook; regressão SQL com PGlite existente |
| Plataforma | Navegadores desktop e mobile, largura mínima de validação de 360 px, teclado |
| Desempenho | Navegação sem requisição adicional; filtrar O(A) e ordenar O(K log K), A passeios da viagem e K do conjunto selecionado; não criar um elemento para cada dia do período |
| Restrições | Sem duração máxima de viagem imposta por esta entrega; sem conversão de fuso; orçamento global, sem alteração de votos ao navegar |
| Escopo | Uma seção do detalhe da viagem, dois componentes de apresentação e funções locais; nenhum serviço pago |

Versões acima são as declaradas em `package.json`, não uma atualização proposta. A documentação instalada de Client Components foi consultada: estado e eventos continuam dentro da fronteira cliente já existente.

## Verificação da constituição

| Princípio | Antes da pesquisa | Após o desenho |
| --- | --- | --- |
| I — Escopo e aprovação | Spec 005 aprovada explicitamente | Plano limitado aos FR-001–FR-016; sem implementação |
| II — Simplicidade | Organização por feature existente | Orquestração em `Itinerary`, componentes controlados e utilitários puros; nenhuma camada de serviço nova |
| III — Integridade | Mutations, validações e RLS existentes | Contratos preservados; filtros visuais não substituem autorização; edição mantém versão esperada e transação atual |
| IV — Interface acessível | Modais e componentes existentes | Navegação por teclado, foco após desaparecimento de ações, 360 px, histórias dos estados novos |
| V — Evidências | Testes e comandos existentes identificados | Guia separa automação simulada, banco local e homologação real; nenhum resultado de execução presumido |

Resultado: critérios atendidos, sem exceções à constituição. A aprovação do escopo não transforma este planejamento em autorização para implementar.

## Estrutura do projeto

### Documentação desta feature

```text
specs/005-roteiro-dia-horario/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── interface.md
│   └── graphql.md
└── checklists/requirements.md
```

`tasks.md` foi gerado por `$speckit-tasks` em 2026-11-13; contém a ordem de execução e dependências, sem tarefas executadas.

### Arquivos previstos na implementação

```text
src/features/trips/
├── lib/itinerary.ts                         # novo: datas, seleção válida e agrupamento
├── lib/itinerary.test.ts                    # novo: regras de apresentação
└── components/
    ├── itinerary.tsx                       # orquestração atual, seleção e mutações
    ├── itinerary-navigation.tsx            # novo: dia e visualização
    ├── itinerary-navigation.stories.tsx     # novo
    ├── itinerary-day.tsx                   # novo: lista do conjunto ativo e estados vazios
    ├── itinerary-day.stories.tsx           # novo
    ├── activity-card.tsx                   # uniformizar horário ausente
    ├── activity-dialog.tsx                 # data inicial da criação e retorno de foco
    ├── activity-form.tsx                   # initialDay separado do modo de edição
    ├── activity-dialog.stories.tsx         # ampliar estados existentes
    ├── activity-form.stories.tsx           # criação em dia selecionado
    ├── trip-details.tsx                    # reset por id da viagem, nunca por refetch
    └── trip-cost-summary.tsx               # explicitar alcance da viagem inteira
e2e/itinerary.spec.ts                       # novo: navegação e transições
e2e/support/fixtures.ts                     # adaptar cenários somente quando necessário
```

Revisar também os testes existentes que assumem lista única, principalmente `activity-dialog.spec.ts`, `edit-activity.spec.ts`, `trip-budget.spec.ts` e `trips.spec.ts`. Preservar suas verificações, ajustando apenas a navegação necessária e o novo destino de foco.

## Fase 0 — Pesquisa concluída

Decisões e evidências estão em [research.md](research.md). Pontos resolvidos:

- Dados e contratos atuais já contêm tudo que a tela precisa.
- Data inicial da criação precisa de propriedade própria: `initialValues` hoje significa edição.
- O polling de 30 segundos não pode remontar o roteiro nem substituir o snapshot do modal.
- Um seletor de data com anterior/próximo permite períodos longos sem enumerar milhares de botões.
- Os filtros novos fazem ações desaparecerem; o retorno de foco precisa considerar o conjunto ativo.

## Fase 1 — Desenho

### Responsabilidades

- `Itinerary`: mantém `selectedDay`, `view`, snapshot do editor, mensagens e chamadas existentes. Recebe a viagem completa; não copia passeios para um estado próprio.
- `ItineraryNavigation`: recebe período, seleção e contagens; apresenta anterior/próximo, campo de data e dois botões de visualização. Não consulta nem grava dados.
- `ItineraryDay`: recebe a lista já filtrada/ordenada, permissões e callbacks das ações. Apresenta título focável, estado vazio, cards e grupo sem horário, sem mutações próprias.
- `lib/itinerary.ts`: funções puras para aritmética e identificação de dias, seleção válida, filtragem e ordenação; sem acoplamento ao Apollo ou ao DOM.
- `ActivityDialog`/`ActivityForm`: recebem `initialDay` opcional para criação; edição continua usando `initialValues`. Capturar o dia na abertura e compartilhar os mesmos defaults entre o campo e a detecção de alterações.
- `TripBudget`: recebe sempre `trip` completo. O resumo identifica “Viagem inteira”; não reutilizar uma cópia da viagem contendo somente a lista filtrada.

### Estado, datas e atualização

- Inicializar no início da viagem e em `program`; remontar intencionalmente apenas quando `trip.id` mudar. Refetch e polling conservam o componente.
- Se o período mudar, manter a seleção válida; caso contrário, redefini-la para o novo início sem trocar a visualização. A redefinição deve ser persistida no estado para não ressuscitar uma seleção inválida em outra atualização.
- Datas continuam strings `YYYY-MM-DD`. Usar UTC somente como representação intermediária de calendário para incremento, diferença de dias e formatação `pt-BR`; não converter horários dos passeios em instantes.
- Filtrar por dia e status antes de ordenar; `startTime: null` vem ao final, com desempate por `id`, como no código atual. Não mutar o array recebido do Apollo.
- Reutilizar respostas completas das mutations e a política atual `activities.merge: false`. Trocar seleção somente após sucesso confirmado; no-op mantém seleção.
- O modal recebe cópia do passeio na abertura. `currentActivity` continua vindo da lista completa apenas para acompanhar estado/avisos; carregar nova versão permanece ação explícita. A mudança de dia exibido não deve ser usada como `key` do formulário.

### Navegação e foco

Os contratos completos estão em [interface.md](contracts/interface.md). O desenho usa um `Input type="date"` com limites do período, botões anterior/próximo e rótulo “Dia N · data · dia da semana”. Todos os dias válidos são alcançáveis, incluindo vazios, sem lista truncada.

“Programação” e “Sugestões” serão botões de seleção com `aria-pressed`, agrupados e rotulados, sem simular tabs incompletas. Manter alvos de 44 px, quebra de linha e textos acessíveis.

Ao fechar o modal, recuperar a ação de origem se ela continuar montada; caso contrário, focar o título da visualização ativa (`tabIndex=-1`). Confirmar, reabrir ou remover também precisa desse fallback quando a ação focada desaparecer. Atualizações de fundo não devem roubar o foco de outro controle.

### Compatibilidade

Nenhum campo, tipo persistido ou endpoint novo. [data-model.md](data-model.md) descreve os dados derivados e [graphql.md](contracts/graphql.md) registra o contrato preservado. Não criar mutação de “remarcar” que contorne `updateActivity` ou preserve votos indevidamente.

## Validação planejada

| Cobertura | Evidência a produzir |
| --- | --- |
| FR-001–FR-004, FR-007, FR-016 | Jest para calendário, limites, bissexto, fuso, filtro, null e desempate; Playwright para navegação |
| FR-005, FR-006, FR-008–FR-010 | Playwright de criação, edição, no-op, confirmação, reabertura, remoção e permissões; regressão do serviço e banco |
| FR-011, FR-012 | Resumo global invariável ao navegar, referências dos passeios preservadas e regressão de orçamento |
| FR-013, FR-014 | Polling controlado, mudança de período, conflito, erro de rede, perda de acesso e rascunho mantido |
| FR-015 | Teclado, foco, estados vazios, viewport 360 px e Storybook |

O [quickstart](quickstart.md) contém comandos, cenários e limites de evidência. Jest permanece em ambiente Node: testes de interação ficam no Playwright, sem instalar outra biblioteca de testes para esta entrega.

## Ordem da implementação futura

1. Funções de calendário/seleção e suas regras verificáveis.
2. Navegação e apresentação do conjunto ativo, com estados no Storybook.
3. Integração no roteiro, data inicial da criação, transições e foco.
4. Ajuste dos testes existentes, cenários novos e checks de regressão.
5. Homologação real com duas contas e atualização das regras vigentes somente quando entregue.

Isso orienta a decomposição futura; não substitui `tasks.md` nem autoriza implementação.

## Complexidade e riscos

Sem violações da constituição ou abstrações adicionais. Riscos prioritários: criação confundida com edição, total calculado sobre lista filtrada, perda de rascunho no polling, datas deslocadas pelo fuso e foco perdido quando um card muda de conjunto. Cada risco tem cenário no guia de validação.

Não há migração a publicar nesta feature. A futura publicação pressupõe o banco já compatível com a versão existente, inclusive orçamento 004. Não aplicar migrações antigas novamente. Rollback de interface não exige transformação de dados.
