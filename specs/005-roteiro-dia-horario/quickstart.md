# Validação — Roteiro por dia e horário

**Estado em 2026-11-13**: guia planejado. Código e testes novos ainda não existem; nenhum comando de teste abaixo foi executado nesta etapa. Os comandos que citam arquivos novos serão aplicáveis após a implementação.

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

Atualizar `docs/mvp.md` apenas quando as regras de interface estiverem implementadas e validadas. Publicação será uma etapa própria; depois dela, conferir no domínio publicado seleção, edição, orçamento e acesso com dados de teste. Esta fase de planejamento não executa publicação.
