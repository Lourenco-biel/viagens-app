# Pesquisa — Roteiro por dia e horário

**Data**: 2026-11-13. Pesquisa do repositório e documentação instalada; sem execução da aplicação ou testes nesta etapa.

## 1. Reutilizar dados e operações

**Decisão**: manter GraphQL, serviço e banco existentes.

**Evidência**: `src/features/trips/model/activity.ts` já contém `day`, `startTime`, `status` e `version`; `graphql/documents.ts` consulta todos os passeios e devolve `TripDetail` nas mutações. `server/trip-service.ts` encaminha edição com versão esperada à operação transacional existente.

**Motivo**: a feature muda consulta e organização visual, não a identidade ou persistência do passeio.

**Alternativas descartadas**: tabela de agenda, query por dia e mutação de remarcação adicionariam duplicação ou risco de contornar a regra de votos.

## 2. Navegação com estado local

**Decisão**: `selectedDay` e `view` em `Itinerary`; componentes controlados para navegação e apresentação.

**Evidência**: `components/itinerary.tsx` já concentra mutações e editor; `TripDetails` consulta com polling de 30 segundos e mantém dados anteriores em falhas transitórias. `src/lib/graphql/provider.tsx` usa cache normalizado e substitui integralmente `activities`.

**Motivo**: a seleção deve reiniciar ao abrir/recarregar e não representa dado compartilhado. Preservar o polling não exige novo mecanismo de sincronização.

**Alternativas descartadas**: Zustand, Redux, Context, parâmetros de URL ou armazenamento local não atendem uma necessidade desta spec. Um hook customizado só para duas seleções não é necessário.

## 3. Dias longos e fusos

**Decisão**: campo de data limitado ao período, com anterior/próximo; cálculo de número do dia sem enumerar o período inteiro. Aritmética e labels em UTC, horário do passeio mantido como texto.

**Evidência**: `model/create-trip-schema.ts` não impõe duração máxima; `lib/format-trip-date.ts` já formata datas com `timeZone: "UTC"`. `Itinerary` já desempata passeios por identificador.

**Motivo**: qualquer dia deve ser alcançável, sem truncamento ou novo limite de negócio. A data do passeio não pode mudar conforme o fuso do navegador.

**Alternativas descartadas**: grade de todos os dias, milhares de opções e biblioteca de calendário; uso de horário local para incrementar datas, que cria dependência do fuso e de horário de verão.

## 4. Criação e edição distintas

**Decisão**: adicionar `initialDay?: string` ao modal e formulário, separado de `initialValues`; usar os mesmos defaults no campo e na detecção de dirty.

**Evidência**: `ActivityForm` define `editing = Boolean(initial)` e captura `initialValues` ao montar. `ActivityDialog` usa a versão do snapshot como key e recebe a atividade atual separadamente.

**Motivo**: preencher o dia com um objeto `initialValues` faria a criação parecer edição. Usar o passeio vivo como valor inicial apagaria alterações locais após polling.

**Alternativas descartadas**: passar um passeio fictício, mudar o schema ou refazer o formulário com outra biblioteca.

## 5. Componentes e acessibilidade

**Decisão**: reutilizar `Input`, `Button`, `ActivityCard` e `ActivityDialog`; grupo de botões pressionáveis para as visualizações, título focável como fallback.

**Evidência**: não há wrapper `Tabs` ou `Select` em `src/components/ui`; existem `Input` e `Button`. `ActivityDialog.finalFocus` atualmente procura o botão editar e depois sugerir; o novo contrato exige título da visualização quando a origem não existir.

**Motivo**: semântica simples e completa sem novas dependências. Filtrar ou mover um card pode desmontar o botão que tinha foco.

**Alternativas descartadas**: `role="tab"` sem navegação e painel correspondentes; focar sempre o botão de sugerir; duplicar o card em duas listas montadas.

## 6. Orçamento e regressão

**Decisão**: preservar `TripBudget` fora do filtro e passar a viagem inteira; explicitar esse alcance no resumo.

**Evidência**: `TripCostSummary` identifica estimativas por pessoa, mas ainda não informa “Viagem inteira”. E2E de edição, modais e orçamento assumem que os passeios de qualquer dia ficam visíveis em uma lista única.

**Motivo**: a navegação não pode diminuir artificialmente o custo confirmado. Os testes precisam navegar para o conjunto correto, sem retirar as verificações existentes.

**Alternativas descartadas**: subtotal por dia e novos totais persistidos, ambos fora do escopo.

## 7. Fronteira cliente e validação

**Decisão**: manter a fronteira cliente atual; Jest para lógica pura e Playwright para DOM, foco e fluxos.

**Evidência**: `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md` orienta componentes cliente para estado/eventos. `jest.config.ts` usa ambiente Node; `playwright.config.ts` já cobre desktop/mobile com servidor de autenticação simulado.

**Motivo**: o desenho cabe na infraestrutura instalada. Testes simulados não comprovam permissões e persistência no Supabase real.

**Alternativas descartadas**: nova página servidor para cada dia, nova biblioteca de testes e alegar homologação com base em mocks.

Não restam dúvidas técnicas bloqueantes para gerar as tarefas. Nenhuma alteração de escopo foi necessária durante a pesquisa.
