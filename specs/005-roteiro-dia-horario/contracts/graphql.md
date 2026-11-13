# Compatibilidade GraphQL — Roteiro diário

Não há mudança de schema, endpoint ou payload nesta feature. A apresentação usa o contrato de `src/features/trips/graphql/documents.ts` e `src/lib/graphql/schema.ts`.

| Operação existente | Entrada relevante | Uso |
| --- | --- | --- |
| `Trip` | `id` | Obter `trip` completo e `viewerId`; conservar polling de 30 s |
| `AddActivity` | `tripId`, `input: ActivityInput` | Criar sugestão no dia escolhido |
| `UpdateActivity` | `id`, `input: ActivityInput`, `expectedVersion` | Alterar conteúdo, dia ou horário com proteção contra conflito |
| `SetActivityStatus` | `id`, `confirmed` | Confirmar ou reabrir, sem mudar a seleção da tela |
| `VoteActivity` | `id`, `voted` | Votar ou retirar voto na sugestão |
| `DeleteActivity` | `id` | Remover com o fluxo de confirmação existente |

`ActivityInput` mantém `title`, `day`, `startTime`, `location` e `estimatedCost`. O horário é string `HH:mm` ou `null`. O detalhe mantém `version`, estado, autoria e votos. O orçamento continua string decimal ou `null`, sem coerção introduzida pela navegação.

As mutations acima devolvem o detalhe da viagem, que deve atualizar o Apollo conforme a política existente de substituição integral de `activities`. Navegação não envia query ou mutation adicional e não modifica o cache para esconder passeios; apenas deriva a lista visível.

## Garantias preservadas

- Serviço e banco continuam responsáveis por acesso, autoria, período e versão; esconder controles não substitui essas verificações.
- Edição efetiva zera votos e reabre confirmados; edição equivalente é no-op. Não criar operação alternativa que altere somente o horário e preserve votos.
- Erros existentes de validação, permissão, ausência, conflito e operação devem manter mensagens e tratamento atuais. Não expor detalhes internos.
- Falha de rede não prova que a operação não ocorreu. Reutilizar controle de versão/releitura existente, sem repetir gravação automaticamente ou anunciar sucesso sem resposta.
- Reduzir o período com passeios fora das novas datas continua bloqueado, sem exceção para sugestões ocultas na visualização atual.

Verificar por regressão os contratos existentes; não criar um segundo conjunto de testes de servidor que apenas repita os atuais. Homologação com duas contas é necessária para comprovar o conjunto integrado, conforme [quickstart](../quickstart.md).
