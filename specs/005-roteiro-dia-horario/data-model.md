# Modelo de dados — Roteiro por dia e horário

## Dados persistidos: sem alteração

| Entidade existente | Campos utilizados | Invariantes |
| --- | --- | --- |
| `TripDetail` | `id`, `startDate`, `endDate`, `isOwner`, `members`, `activities`, `budgetPerPerson` | Período inclusivo; lista completa mantida no Apollo; orçamento da viagem inteira |
| `Activity` | `id`, `day`, `startTime`, `title`, `location`, `estimatedCost`, `status`, `createdBy`, `votes`, `votedByMe`, `version` | Dia válido dentro da viagem; horário `HH:mm` ou `null`; identidade e autoria preservadas |

`status` continua `proposed` ou `confirmed`. `version` e `expectedVersion` mantêm o controle de conflito atual. Nenhum campo persistido de ordenação, duração, fuso ou dia de roteiro é necessário.

## Estado local de apresentação

| Estado | Tipo conceitual | Ciclo de vida |
| --- | --- | --- |
| `selectedDay` | String `YYYY-MM-DD` | Inicializa em `trip.startDate`; muda por navegação ou sucesso de criação/edição; ajusta se sair do período |
| `view` | `program` ou `suggestions` | Inicializa em `program`; preserva ao trocar dia; criação/edição efetiva seleciona `suggestions` |
| Editor | Snapshot de `Activity` ou dia inicial de criação | Capturado ao abrir; polling não substitui o rascunho; nova versão só por ação explícita |

A troca de viagem reinicia o estado. Refetch da mesma viagem não reinicia seleção, modal ou rascunho. Nada disso é salvo no banco, URL ou armazenamento do navegador.

## Valores derivados

- Número do dia: distância de calendário entre início e seleção, mais um.
- Rótulo: “Dia N · data · dia da semana”, em português, sem deslocamento de fuso.
- Programação: passeios cujo dia é o selecionado e estado é `confirmed`.
- Sugestões: passeios cujo dia é o selecionado e estado é `proposed`.
- Contagens: tamanho de cada conjunto no dia, independentemente da visualização ativa.
- Ordem: horário crescente, `null` ao final e `id` crescente como desempate. Trabalhar em cópia, preservando a lista recebida.
- Grupo sem horário: subconjunto com `startTime === null`; `00:00` não pertence a ele.

Nenhuma lista completa de dias precisa ser materializada. O seletor permite qualquer data válida do período e a navegação anterior/próximo respeita as extremidades.

## Transições

| Evento | Seleção | Dados persistidos |
| --- | --- | --- |
| Abrir/recarregar viagem | Início + `program` | Inalterados |
| Escolher dia válido | Novo dia + visualização atual | Inalterados |
| Escolher visualização | Dia atual + nova visualização | Inalterados |
| Período mudou e seleção ficou inválida | Novo início + visualização atual | Somente alteração de viagem já autorizada por seu fluxo |
| Criar passeio com sucesso | Dia salvo + `suggestions` | Criação existente, inicialmente `proposed` |
| Editar com alteração efetiva | Dia salvo + `suggestions` | Operação existente zera votos e reabre confirmado |
| Salvar edição equivalente | Manter | Inalterados, conforme no-op existente |
| Confirmar/reabrir/remover | Manter | Operação existente; recomputar lista e contagens |
| Cancelar ou falhar | Manter | Sem gravação causada pelo cancelamento/falha; em falha de rede ambígua, reconciliar com leitura e controle de versão existente |
| Polling da mesma viagem | Manter, salvo dia inválido | Refletir resposta autorizada; rascunho permanece separado |
| Perder acesso | Ocultar roteiro | Nenhuma escrita permitida |

## Validação e integridade

Reutilizar `activitySchema`, validação de período no formulário/serviço e garantias atuais do banco. O dia digitado no seletor só altera a apresentação se for completo, válido e estiver no período; entrada inválida não apaga a seleção válida nem envia mutation.

O uso de UTC é apenas para operar sobre datas civis, não para atribuir fuso ao passeio. Horários continuam textuais. Comparações de dias usam a representação ISO normalizada; testes devem cobrir virada de mês/ano, ano bissexto e fusos distintos.

Sem migração, backfill ou novo relacionamento. As regras de redução do período e de edição de passeios existentes permanecem como fonte de integridade.
