# 005 — Roteiro por dia e horário

**Branch**: `codex/005-roteiro-dia-horario`

**Criada em**: 2026-11-13

**Status**: Em validação — implementação e checks locais concluídos em 2026-11-16. Homologação com duas contas no Supabase pendente; evidências em [quickstart.md](quickstart.md). Sem push ou publicação nesta etapa.

**Aprovação**: registrada pelo comando `$speckit-plan` em 2026-11-13, com orientação explícita para não implementar nesta etapa.

**Solicitação**: Organizar os passeios da viagem em uma programação por dia e horário.

O roteiro deve permitir consultar cada dia da viagem, distinguindo passeios confirmados de sugestões em votação. Os passeios já possuem dia obrigatório e horário opcional; esta entrega melhora sua organização e consulta, preservando as regras de edição, votos e orçamento.

## Cenários de uso e testes

### História 1 — Consultar a programação do dia (Prioridade: P1)

Organizador e participantes consultam os passeios confirmados de um dia em ordem de horário.

**Valor**: identificar o que está decidido e quando cada passeio começa.

**Teste independente**: abrir uma viagem de três dias, incluindo um vazio e passeios com e sem horário; navegar entre os dias e conferir a programação.

**Cenários de aceite**:

1. **Dada** uma viagem com vários dias, **quando** o roteiro é aberto, **então** o primeiro dia fica selecionado e todos os dias do período ficam disponíveis, inclusive os vazios.
2. **Dado** um dia com confirmados às 14:00, 09:00 e sem horário, **quando** exibida a programação, **então** aparecem 09:00 e 14:00, seguidos do grupo “Horário a definir”.
3. **Dado** um dia sem confirmados, **quando** selecionado, **então** aparece “Nenhum passeio confirmado neste dia”; suas sugestões continuam acessíveis na visualização “Sugestões”.
4. **Dado** um membro com acesso, **quando** navega no celular ou por teclado, **então** consegue selecionar qualquer dia e identificar a seleção ativa.

### História 2 — Distinguir sugestões de decisões (Prioridade: P1)

Os membros alternam entre “Programação” e “Sugestões” para o dia selecionado, mantendo votação e confirmação nas sugestões.

**Valor**: evitar que um passeio ainda em votação seja interpretado como compromisso do grupo.

**Teste independente**: usar um dia com passeios nos dois estados e confirmar ou reabrir um deles; verificar sua transferência entre as visualizações.

**Cenários de aceite**:

1. **Dado** um dia com dois confirmados e três sugestões, **quando** alternadas as visualizações, **então** cada uma mostra somente os passeios correspondentes e sua quantidade.
2. **Dada** uma sugestão, **quando** confirmada pelo organizador, **então** sai de “Sugestões”, entra em “Programação” no mesmo dia e passa a compor o custo confirmado. Reabrir realiza o movimento inverso, conforme as regras atuais.
3. **Dado** um dia selecionado, **quando** acionado “Sugerir passeio”, **então** o modal começa com essa data preenchida e permite escolher outro dia válido; após salvar, a tela mostra “Sugestões” no dia escolhido.

### História 3 — Ajustar dia e horário (Prioridade: P2)

A edição existente permite reorganizar os passeios, mantendo explícito o impacto sobre votos e confirmação.

**Valor**: corrigir a programação sem duplicar passeios nem manter votos sobre uma proposta alterada.

**Teste independente**: editar dia e horário de uma sugestão e de um confirmado; conferir posição, permissões, votos, orçamento e persistência após recarga.

**Cenários de aceite**:

1. **Dado** um confirmado com votos, **quando** o organizador salva outro dia ou horário após confirmar o impacto, **então** os votos são zerados, o passeio volta a “Sugestões” no novo dia e sai do custo confirmado. A tela acompanha esse dia e essa visualização.
2. **Dada** uma sugestão própria, **quando** seu autor ainda participante altera o horário, **então** a edição é permitida e reinicia os votos; outro participante não pode fazer essa edição.
3. **Dado** um confirmado, **quando** salvo sem alteração efetiva, **então** votos, confirmação, programação, seleção da tela e custo permanecem iguais.
4. **Dado** um modal em edição, **quando** ocorre falha ou conflito com outra alteração, **então** o preenchimento é preservado, sem sobrescrita silenciosa. Cancelar com alterações pede confirmação de descarte.

### Casos de borda

- Viagem de um dia ou sem passeios: manter todos os dias disponíveis e os estados vazios apropriados.
- Horário ausente: indicar “Horário a definir”, sem tratar como meia-noite. `00:00` e `23:59` são válidos.
- Horários iguais: permitir ambos e manter ordem estável; não presumir conflito, pois não há duração cadastrada.
- Dispositivos em fusos diferentes: mostrar a mesma data e hora informadas, sem conversão automática.
- Data fora do período ou horário inválido: impedir o salvamento e indicar o campo, sem alterar dados anteriores.
- Redução do período: manter o bloqueio existente quando qualquer passeio, inclusive sugestão, ficaria fora das novas datas.
- Alteração permitida no período: atualizar os dias disponíveis; manter o selecionado se ainda existir ou selecionar o novo primeiro dia.
- Passeio removido ou perda de acesso durante edição: rejeitar a gravação, informar a situação e não recriar o passeio.

## Requisitos

### Requisitos funcionais

- **FR-001**: disponibilizar todos os dias entre início e término da viagem, inclusive, em ordem cronológica, identificados por “Dia N”, data e dia da semana. O primeiro dia corresponde ao início da viagem.
- **FR-002**: iniciar em “Programação” no primeiro dia; preservar o dia ao alternar visualizações e a visualização ao trocar de dia. Uma nova abertura ou recarga retorna ao estado inicial.
- **FR-003**: separar “Programação” e “Sugestões”, mostrando respectivamente confirmados e passeios em votação do dia selecionado, com a contagem de cada conjunto.
- **FR-004**: ordenar cada conjunto por horário crescente; colocar os sem horário ao final, sob “Horário a definir”. Empates devem manter ordem estável após recarga, sem ordenação manual.
- **FR-005**: apresentar nome, horário ou sua ausência, local quando informado e custo estimado por pessoa. Preservar as ações e permissões existentes, incluindo voto, confirmação, reabertura, edição e remoção.
- **FR-006**: apresentar estados vazios distintos nas duas visualizações e manter “Sugerir passeio” disponível aos membros, com o dia selecionado preenchido no modal.
- **FR-007**: manter dia obrigatório dentro do período e horário opcional em formato de 24 horas `HH:mm`. Limpar o horário leva o passeio ao grupo “Horário a definir”.
- **FR-008**: permitir ao organizador editar qualquer passeio; permitir ao participante editar somente sua própria sugestão em votação. Pessoas externas ou removidas não podem consultar nem alterar o roteiro, mesmo por acesso direto.
- **FR-009**: preservar o efeito de toda edição efetiva, inclusive dia ou horário: zerar votos e reabrir confirmados. Informar o impacto antes da gravação e pedir confirmação quando houver votos ou confirmação. Salvar dados equivalentes mantém o estado anterior.
- **FR-010**: após criar ou editar com alteração efetiva, selecionar o dia salvo e “Sugestões”. Ao confirmar, reabrir ou remover, manter dia e visualização atuais e atualizar listas, contagens e mensagem de resultado.
- **FR-011**: manter o resumo de orçamento referente à viagem inteira, independentemente da seleção, com esse alcance identificado. Não criar subtotais diários nem alterar valores por apenas navegar.
- **FR-012**: preservar os passeios existentes, sem duplicação ou alteração automática de datas, horários, votos, autoria, custos e confirmação. Reutilizar dia e horário já informados.
- **FR-013**: atualizar a programação após mudanças salvas e manter a atualização entre membros já existente. Atualizações recebidas não podem substituir rascunhos nem mudar a seleção, exceto quando o dia deixa de existir.
- **FR-014**: manter recuperação de falhas, confirmação de descarte, proteção contra envio duplicado e conflitos de edição. Revalidar permissões, período e estado atual ao salvar, sem alterações parciais.
- **FR-015**: permitir operação por teclado e em telas a partir de 360 px, sem rolagem horizontal da página. Todos os dias devem ser alcançáveis; seleção, foco e nomes das ações devem ser perceptíveis. Modais devolvem foco à ação de origem ou, se ela desaparecer, ao título da visualização ativa.
- **FR-016**: exibir “Horários locais dos passeios” e os horários informados para cada passeio, sem conversão pelo fuso do dispositivo, cálculo de deslocamento ou detecção de sobreposição.

### Entidades principais

- **Viagem**: período que determina os dias disponíveis, membros, organizador e orçamento por pessoa.
- **Dia do roteiro**: data da viagem, número sequencial e conjuntos de passeios confirmados e sugeridos. Não representa um cadastro independente.
- **Passeio**: atividade existente com dia, horário opcional, local, custo, autoria, votos e estado de votação ou confirmação.

## Critérios de sucesso

### Resultados mensuráveis

- **SC-001**: em uma viagem de três dias, todos ficam acessíveis, inclusive um vazio; cada passeio aparece uma única vez na combinação correta de dia e visualização (FR-001–FR-006).
- **SC-002**: horários `00:00`, `09:00`, `14:00`, `23:59`, iguais e ausentes aparecem na ordem prevista e mantêm os mesmos valores em dispositivos com fusos diferentes (FR-004, FR-007, FR-016).
- **SC-003**: criar, editar, confirmar, reabrir e remover atualiza posição, contagens e seleção conforme as regras; o resultado permanece após recarga e aparece para outro membro na próxima atualização bem-sucedida (FR-009, FR-010, FR-013).
- **SC-004**: organizador, autor, outro participante, pessoa externa e membro removido respeitam a matriz de permissões; envio inválido, conflito e falha não deixam alterações parciais (FR-007–FR-009, FR-014).
- **SC-005**: navegar por todos os dias e visualizações não modifica orçamento nem dados existentes; editar e reconfirmar conserva a inclusão apenas dos custos confirmados (FR-011, FR-012).
- **SC-006**: os três fluxos podem ser concluídos em desktop, tela de 360 px e apenas por teclado, com estados vazios, erros, seleção e retorno de foco verificáveis (FR-006, FR-014, FR-015).

## Premissas e limites

- Duas visualizações no detalhe da viagem, sem nova página de calendário; organização aprovada com o escopo em 2026-11-13.
- Dia permanece obrigatório; “Sem dia definido”, duração e horário de término ficam fora desta entrega.
- Criação e edição continuam em modal. Remarcar não cria exceção à regra de reiniciar votos e reabrir confirmados.
- Viagens próximas, em andamento e concluídas mantêm as permissões atuais, sem bloqueio adicional por data.
- Dependências: acesso à viagem, passeios, edição com controle de conflitos, votação, confirmação e orçamento existentes. Referências: [MVP](../../docs/mvp.md), [edição](../../docs/specs/001-edicao-de-passeios.md), [modais](../../docs/specs/002-navegacao-e-modais-de-passeios.md) e [orçamento](../004-orcamento-estimado/spec.md).
- Fora do escopo: arrastar e soltar, edição em lote, otimização de roteiro, mapas, deslocamentos, alertas de conflito, notificações, exportação ou sincronização de calendário, IA, reservas e conversão de fusos.
- Não exige contratação de serviços. Plano técnico e tarefas estão definidos; implementação e homologação permanecem pendentes. Esta spec não comprova entrega.
