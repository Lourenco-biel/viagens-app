# Contrato de interface — Roteiro diário

## Composição e controles

Dentro da seção existente “Roteiro”, manter a ação “Sugerir passeio” e o resumo global. Abaixo, apresentar navegação de dia, escolha de visualização e lista ativa.

| Elemento | Contrato |
| --- | --- |
| Campo “Dia do roteiro” | `Input type="date"`, label associado, `min=startDate`, `max=endDate`; permite alcançar qualquer dia, inclusive vazio |
| “Dia anterior” / “Próximo dia” | Botões com nomes acessíveis, desabilitados nos limites; não dependem da existência de passeios |
| Identificação do dia | “Dia N · data · dia da semana”, com data sem conversão para o fuso do dispositivo |
| Visualizações | Grupo rotulado “Visualização do roteiro”; botões “Programação (N)” e “Sugestões (N)” com `aria-pressed`; seleção visual além da cor |
| Título da lista | Identifica visualização e dia; possui identificador estável e `tabIndex=-1` para retorno de foco |
| Horários | Nota “Horários locais dos passeios”; horário textual em 24 horas; grupo e cards sem horário usam “Horário a definir” |
| Orçamento | Identificação “Viagem inteira”; total considera todos os confirmados da viagem, não apenas o dia exibido |

O campo de data pode manter um rascunho de digitação local. Data incompleta, inválida ou fora do período não altera `selectedDay`; indicar a validação ao concluir a edição. Data válida confirma a escolha. Anterior/próximo ou mudança externa da seleção sincronizam o campo com o dia efetivo. Não implementar um calendário customizado.

Não atribuir semântica `tab` aos botões de visualização. A operação por teclado segue o comportamento nativo de botões e input; os controles quebram linha em 360 px. Todos os alvos de ação têm ao menos 44 px de altura.

## Componentes controlados

- `ItineraryNavigation`: período, dia efetivo, visualização, duas contagens e callbacks de mudança. Pode manter somente o rascunho do input de data; não recebe mutations.
- `ItineraryDay`: dia, visualização, lista ordenada, permissões, estado de envio e callbacks por passeio. Reutiliza `ActivityCard`; não replica regras de autorização em uma segunda implementação.
- `ActivityDialog` e `ActivityForm`: adicionar `initialDay?: string`, aplicado apenas à criação, com fallback para `startDate`. `initialValues` continua exclusivo da edição; defaults, dirty e valor inicial do input devem usar a mesma data capturada.
- Retorno de foco do modal: permitir ao orquestrador fornecer um destino de fallback, preservando o comportamento seguro nos demais usos e histórias. O roteiro fornece o título ativo; os consumidores existentes não precisam conhecer sua estrutura.

## Seleção após ações

Seguir a tabela de [transições](../data-model.md). Não mudar dia ou visualização antes da resposta bem-sucedida. Para no-op, reutilizar `sameActivityValues` sobre o snapshot e os valores normalizados, sem inventar comparação de campos alternativa.

Confirmar, reabrir e remover mantêm a visualização: o card pode desaparecer. Anunciar o resultado em mensagem de status, incluindo que o passeio passou para a outra visualização quando aplicável. Não alternar automaticamente para acompanhar essas ações.

## Foco e modais

1. Abrir modal leva foco ao primeiro campo; snapshot e dia inicial são capturados nesse momento.
2. Manter confirmação de impacto, descarte e bloqueio de envio/fechamento enquanto há gravação.
3. Fechar devolve foco à ação de origem, se montada e habilitada; se ela não existir, ao título ativo após a nova seleção renderizar.
4. Após confirmar/reabrir/remover, usar o título ativo quando o controle que tinha foco desaparecer. Um polling que remove o card focado usa o mesmo fallback; não mover o foco se outro controle continua ativo.
5. Ao trocar dia ou visualização manualmente, manter foco no controle acionado. Não usar foco automático no painel em toda renderização.
6. Atualização de versão recebida durante edição não remonta o formulário. “Carregar versão atual” continua sendo ação explícita com confirmação de descarte.

## Estados

| Situação | Resultado |
| --- | --- |
| Programação vazia | “Nenhum passeio confirmado neste dia”; acesso a sugestões e criação disponível |
| Sugestões vazias | “Nenhuma sugestão neste dia”; ação “Sugerir passeio” disponível |
| Viagem sem passeios | Navegação completa e mesmos estados vazios; não ocultar os dias |
| Envio pendente | Preservar bloqueio existente contra ações duplicadas e anúncio do envio |
| Erro de formulário/rede | Preservar valores, mostrar mensagem adequada e permitir nova tentativa |
| Conflito | Preservar rascunho e oferecer carregamento explícito da versão atual |
| Atualização transitória falhou | Manter últimos dados confirmados, seleção e aviso atual de `TripDetails` |
| Acesso negado | `TripDetails` oculta o roteiro; não ressuscitar dados anteriores por uma falha transitória posterior |

## Storybook e regressão

Documentar navegação no primeiro/último dia, viagem de um dia e intervalo longo; programação com horários iguais/ausentes; sugestões; estados vazios; criação com dia predefinido; erro e foco após origem removida. Stories de componentes de apresentação não precisam de Apollo; callbacks podem ser simulados.

Preservar as histórias de edição, conflito e envio existentes. Validar o comportamento integrado de foco, polling e mutations no Playwright; uma story isolada não comprova integração.
