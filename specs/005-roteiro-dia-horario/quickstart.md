# Validação — Roteiro por dia e horário

**Estado em 2026-11-16**: implementação e checks locais concluídos; homologação real pendente (T026), seguida do fechamento documental (T027). Resultados estão no registro de execução ao final; os passos deste guia não representam testes concluídos por si só.

## 1. Ambiente

No WSL Ubuntu, usar Node 24 e executar na raiz:

```bash
cd /home/gabriel/projects/viagens-app
node --version
git status --short --branch
```

Instalar dependências com `npm ci` apenas se necessário, mantendo o lockfile. Não são previstas novas dependências, variáveis ou migrações para 005. O ambiente real deve estar compatível com a aplicação existente, incluindo orçamento 004.

Para os testes E2E simulados, as portas 3100 e 54329 precisam estar livres. `playwright.config.ts` inicia autenticação simulada e o app, com `.next-e2e`; não utiliza as credenciais reais do Supabase nesses fluxos.

## 2. Regras e regressão automatizada

Após implementar os arquivos previstos, executar sequencialmente:

```bash
npm test -- --runInBand
npm run test:db
npm run lint
npm run typecheck
npm run test:e2e -- --workers=1
npm run build
npm run build-storybook
```

Evitar builds e testes pesados em paralelo no WSL. Se houver falha, corrigir e repetir os checks afetados; registrar qualquer teste não executado e o motivo.

Para o utilitário novo, comprovar independência do fuso:

```bash
TZ=America/Sao_Paulo npm test -- --runInBand --runTestsByPath src/features/trips/lib/itinerary.test.ts
TZ=Pacific/Auckland npm test -- --runInBand --runTestsByPath src/features/trips/lib/itinerary.test.ts
```

Cobrir viagem de um dia, intervalo longo sem lista enorme, limites inclusivos, viradas de mês/ano, fevereiro bissexto, escolha inválida e atualização do período. Conferir `00:00`, `23:59`, horários iguais, `null` ao final, desempate por `id` e array de entrada intacto.

O novo `e2e/itinerary.spec.ts` deve usar os projetos desktop/mobile existentes, adicionar cenário explícito de viewport 360 px e comparar datas/horários em contextos com fusos diferentes. Testar recarga com a mesma fonte de dados simulada e reset da seleção; isso não comprova persistência no banco.

## 3. Cenários de interface

Preparar uma viagem de três dias com: dois confirmados em horários fora de ordem, um confirmado sem horário, duas sugestões, um dia sem confirmados e um dia sem passeios. Incluir atividades em dias distintos e um orçamento global.

| Cenário | Resultado esperado |
| --- | --- |
| Abrir, trocar dia e trocar visualização | Primeiro dia/programação na abertura; troca de dia preserva visualização e vice-versa; contagens do dia corretas |
| Dia vazio e viagem de um dia | Navegação e criação disponíveis; anterior/próximo bloqueados nos limites |
| Horários iguais e ausentes | Ordenação estável, `00:00` distinto de ausência, grupo “Horário a definir” ao final |
| Sugerir no segundo dia | Modal começa no segundo dia e continua em modo criação; fechar sem editar não pede descarte |
| Criar para outro dia | Depois do sucesso, selecionar esse dia/sugestões; falha preserva preenchimento e seleção anterior |
| Editar confirmado para outro dia/horário | Aviso e confirmação; votos zerados; reabertura; seleção acompanha destino; custo sai dos confirmados |
| Salvar edição equivalente | Nenhum reset de votos, estado, seleção ou custo |
| Confirmar, reabrir e remover | Seleção mantida; listas/contagens atualizadas; resultado anunciado e foco recuperado se a ação desaparecer |
| Autor, outro participante e organizador | Ações correspondem às permissões existentes; participante não edita confirmado |
| Navegar por todos os dias | Orçamento global e dados não se alteram; nenhum novo pedido causado pela navegação |
| Polling com rascunho e nova versão | Seleção/rascunho preservados; conflito não sobrescreve dados; carregar versão atual exige ação explícita |
| Período atualizado | Dia válido permanece; dia removido da faixa volta ao novo início sem trocar visualização |
| Falha transitória e perda de acesso | Últimos dados mantidos apenas em falha transitória; acesso negado oculta o roteiro |
| Teclado e 360 px | Todos os dias/ações alcançáveis, nomes e seleção acessíveis, sem overflow da página, foco coerente |

Adaptar testes antigos para escolher dia/visualização antes de procurar os cards. Atualizar a expectativa antiga de fallback para “Sugerir passeio” quando o novo contrato determinar o título ativo; não remover o teste de perda de foco.

## 4. Storybook

```bash
npm run storybook
```

Revisar navegação, lista diária e modais nos estados definidos em [interface.md](contracts/interface.md), incluindo textos longos, ausência de horário, erro, vazio e uso por teclado. Não registrar uma story como comprovação de mutation ou autorização real.

## 5. Homologação com Supabase

Somente em ambiente autorizado, com dados descartáveis e duas contas: organizador e participante. Não registrar senhas, tokens ou variáveis de ambiente nas evidências.

```bash
npm run dev
```

1. Criar viagem de teste com três dias e passeios nos dois estados, com e sem horário.
2. Conferir persistência de criação/edição após recarga; a seleção da tela deve voltar ao primeiro dia/programação.
3. Em outra sessão, selecionar um dia diferente; mudar um passeio na primeira sessão e conferir a próxima atualização bem-sucedida. A seleção da segunda sessão deve permanecer.
4. Alterar horário de confirmado com votos; confirmar a reabertura, votos zerados e orçamento atualizado. Reconfirmar e conferir custo global nas duas sessões.
5. Verificar edição permitida ao autor de sugestão e negada ao outro participante/autor de confirmado. Reutilizar a validação direta existente de serviço/banco quando necessário; controles ocultos não provam autorização.
6. Remover o participante e conferir perda de acesso. Nenhum dado anterior deve reaparecer depois de uma falha de rede.
7. Tentar reduzir o período sobre um passeio e conferir o bloqueio. Verificar viagens existentes sem alteração de dados ao apenas navegar.

Se não houver ambiente disponível, registrar homologação pendente; testes com mocks e PGlite não substituem esta etapa. Não aplicar migração inicial ou outras migrações novamente para executar 005.

## 6. Evidências e entrega

Registrar data, comando/cenário, ambiente, resultado e limitações. Relacionar resultados a SC-001–SC-006. Separar checks locais, homologação, commit, push e deploy; não marcar entrega concluída só porque os documentos foram gerados.

Atualizar `docs/mvp.md` apenas quando as regras de interface estiverem implementadas e validadas. Publicação será uma etapa própria; depois dela, conferir no domínio publicado seleção, edição, orçamento e acesso com dados de teste.

## Registro de execução — 2026-11-16

- T001: Node v24.14.0 no WSL Ubuntu; branch `codex/005-roteiro-dia-horario`; ignores existentes cobrem ambiente, dependências e artefatos. Nenhuma dependência ou serviço novo.
- T002: identificadores únicos no mock de criação; cenário diário em `e2e/itinerary.spec.ts`, junto de seus testes, sem alterar dados padrão dos demais fluxos.
- T003/T004: teste inicialmente falhou por utilitário inexistente; após implementação, 4 testes passaram, também sob `America/Sao_Paulo` e `Pacific/Auckland`.
- T005: teste de consulta inicialmente falhou pela ausência do seletor “Dia do roteiro”, antes da integração.
- Primeira execução US1: 8/10 E2E passaram. Dois cenários usavam um único Tab para sair do input de data, mas o navegador ainda navegava seus segmentos internos; teste ajustado para transferir foco explicitamente e verificar a validação de blur.
- Homologação Supabase e publicação ainda não executadas para 005.
- T011: após corrigir a saída de foco do input, os dois cenários de seleção e troca de viagem passaram em desktop/mobile (4 testes). Somados aos 8 já aprovados, os 12 cenários únicos de US1 passaram.
- T012–T017: criação inicialmente falhou pela data inicial incorreta. Após implementação, os 4 testes de criação/falha passaram em desktop/mobile. Voto, confirmação, reabertura, remoção e orçamento global mantêm o fluxo; 14 cenários únicos passaram, incluindo os 6 de modal existentes. Persistência aferida apenas no mock.
- Uma execução concorrente acidental do runner interrompeu a coleta de um trace; a execução sequencial seguinte passou nos 8 cenários de modal/orçamento. Não houve falha funcional nesse caso.
- T018–T023: testes de mudança de dia e origem removida falharam antes da implementação. O retorno de foco precisou aguardar o commit do React, pois o modal resolve seu destino antes de reabilitar os controles. Após o ajuste, 44 testes de roteiro, edição e modal passaram nos projetos desktop/mobile. Incluem no-op, custo/votos, conflito, atualização de período, rascunho, perda de acesso e foco após remoção recebida por polling.
- Regressão parcial: Jest 108/108 e banco PGlite 21/21, incluindo os 9 testes de edição; lint e typecheck aprovados. Banco simulado não comprova homologação remota.
- Revisão de interface: controles do roteiro e formulário ajustados para 44 px. Captura de 360 px revisada: navegação, contagens, custos globais e cards sem overflow; ordenação e ausência de horário legíveis. Captura do modal desktop revisada; testes cobrem foco, descarte e viewport baixo.
- Gabriel confirmou disponibilidade para homologar com duas contas no app local após os checks. T026 continua pendente até o relato dessa execução; nenhuma credencial foi solicitada.
- T024: execução completa de E2E teve 136 aprovações, 3 falhas e 1 skip. Duas falhas eram do mesmo teste antigo de participantes, que precisava selecionar dia/sugestões; a terceira foi timeout de 5 segundos aguardando o modal de convite após login. Após ajustar somente o teste de participantes e tornar explícita a espera do controle antes de medir 44 px, os 6 cenários afetados passaram em desktop/mobile. Login passou sem mudança de código ou timeout. Resultado agregado: 139 cenários únicos aprovados e 1 skip preexistente de nova aba em mobile; não foi uma execução única sem falhas.
- `npm run build` aprovado. `npm run build-storybook` aprovado, com avisos de diretivas `use client` nas dependências e tamanho dos chunks do Storybook; não houve erro de build.
- T025: contratos GraphQL, serviço, provider Apollo, dependências e migrações permaneceram sem alterações. Orçamento recebe a viagem integral. Seleção é estado local; nenhum novo serviço, store ou mecanismo de persistência.
- Hooks: `.specify/extensions.yml` ausente; nenhum `after_implement` registrado.

## Revisão de cobertura

| Requisitos / critérios | Evidência local | Limite |
| --- | --- | --- |
| FR-001–FR-004; SC-001 | Utilitário e E2E de calendário, filtros, contagens, limites, recarga e troca de viagem | Dados simulados |
| FR-007, FR-016; SC-002 | Ordenação, nulos, datas inválidas, bissexto e execuções em São Paulo/Auckland | Sem conversão de horários |
| FR-005, FR-006, FR-009, FR-010, FR-013; SC-003 | Criação, edição, no-op, votação, confirmação, remoção e polling | Atualização entre contas reais pendente |
| FR-008, FR-014; SC-004 | Jest do serviço, 21 testes de banco e E2E de permissões, conflitos, rascunhos e revogação | Supabase remoto pendente |
| FR-011, FR-012; SC-005 | Orçamento global, reconfirmação, no-op, ausência de requests na navegação e entrada imutável | Preservação de viagens reais será homologada |
| FR-015; SC-006 | Desktop/mobile, 360 px, teclado, foco, modal baixo e controles de 44 px | Revisão visual local; não comprova publicação |

## Versionamento e próximo passo

- `782b7a1`: navegação diária, listas e ordenação.
- `dbecce9`: criação no dia selecionado e transições de status.
- `72fb5af`: edição, seleção e recuperação de foco.
- `4d0a145`: acessibilidade de 44 px e regressão de participantes.
- Branch local: `codex/005-roteiro-dia-horario`. Nenhum push ou deploy executado.
- Executar a seção 5 com duas contas e dados descartáveis. Somente após evidência real marcar T026, fechar T027 e atualizar as regras vigentes em `docs/mvp.md`.
