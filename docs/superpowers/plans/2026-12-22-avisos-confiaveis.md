# Avisos confiáveis: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking. Não use subagentes nem revisores avulsos: a revisão é a do hook.

**Goal:** nada vencido some do sino, a fatura paga tem uma marcação só (por cartão e mês) e cada aviso abre onde se
resolve.

**Architecture:** a `casa-api` passa a listar e marcar faturas por cartão usando `cartao_fatura_paga`, e a agenda lê a
mesma fonte. No front, `lib/financas/pendencias.ts` junta contas e faturas não pagas numa lista só, usada pelo sino e
pela faixa de atrasados em Finanças.

**Tech Stack:** Java 25, Spring Boot, JPA, PostgreSQL 18, Flyway; React 19, TypeScript, MUI 9, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-avisos-confiaveis-design.md`

## Global Constraints

- Java segue a skill `especialista-java`; React segue `especialista-react`. TDD: ver cada teste falhar antes do código.
- Sem comentários novos no código. Sem dependência nova. Nomes em português. Dados de teste claramente fictícios.
- Nunca ler nem alterar dados de produção. A migration é escrita e testada aqui; o usuário aplica.
- **Um commit só por projeto, no fim (Tarefa 9)**, e só depois de o usuário pedir. As outras tarefas terminam com os
  testes passando, sem commit.
- Janela de atraso: os 12 meses antes do mês atual, mais o atual. Aviso de vencimento próximo: até 3 dias; urgente até
  amanhã. Até 3 itens, um aviso para cada; acima disso, um só.
- "Marcar todas" grava o vencimento de cada item como data do pagamento.

## Review Focus

- Marcar no sino com Finanças aberta: a tabela precisa se atualizar, e marcar em Finanças precisa atualizar o sino
  (Tarefa 7).
- Olhar um mês antigo em Finanças: a faixa continua mostrando os atrasos até hoje, não até aquele mês (Tarefa 6).
- Admin olhando outra pessoa: a faixa mostra os atrasos dela, e o sino continua com os de quem entrou (Tarefa 6).
- "Marcar todas" falha no meio: o que gravou fica marcado, e a tela diz quantas faltaram (Tarefa 6).
- Dois toques em "Marcar como paga": só um pedido sai (Tarefa 7).

---

### Tarefa 1: API lista e marca faturas por cartão

**Files** (em `/opt/projetos/casa-api`, pacote `com.kowalski.casaapi`):

- Modify: `fatura/{FaturaService,FaturaController,FaturaControllerDoc,FaturaResponse}.java`, `compra/CartaoService.java`,
  `compra/CompraService.java`, `compra/CompraParcelaRepository.java`, `compra/FaturaPagaDoCartaoRepository.java`,
  `README.md` (linha da rota de faturas)
- Delete: `fatura/{FaturaPaga,FaturaPagaRepository,FaturaInput}.java` e `FaturaInputTest`
- Test: `fatura/FaturaServiceTest` (reescrito), `compra/CartaoServiceTest`, `ContratoEndpointsTest`,
  `AcessoDeOutraPessoaTest`, `config/SecurityConfigTest`, `e2e/CasaApiE2ETest`

**Interfaces produzidas:**

```java
record FaturaResponse(UUID cartaoId, String cartao, String competencia, LocalDate vencimento, BigDecimal total,
                      boolean paga, LocalDate dataPagamento)
// FaturaService
List<FaturaResponse> doPeriodo(Long pessoaId, LocalDate de, LocalDate ate)
SituacaoDaFatura marcar(UUID cartaoId, LocalDate competencia, SituacaoDaFaturaInput dados)
// CartaoService
Map<FaturaPagaDoCartao.Id, LocalDate> pagamentos(Collection<UUID> cartoes, LocalDate de, LocalDate ate)
// CompraService: substitui totaisDosCartoesComVencimento e passa a trazer cartão sem dia de vencimento
List<TotalDoCartaoNoMes> totaisDosCartoes(Long pessoaId, YearMonth de, YearMonth ate)
boolean temParcelaNoCartao(Long pessoaId, UUID cartaoId, LocalDate competencia)
```

Rotas: `GET /v1/faturas?pessoaId=&de=2026-01&ate=2026-12` e `PUT /v1/faturas/{ano}/{mes}/cartoes/{cartaoId}`. Saem o
`GET` e o `PUT /v1/faturas/{ano}/{mes}`.

- [ ] **Passo 1: testes do serviço (vermelho).** Em `FaturaServiceTest`, com mocks de `CompraService`, `CartaoService` e
      `UsuarioLogado`:
  - `umaLinhaPorCartaoEMesComVencimentoETotal`: cartão dia 31 em 2027-02 tem `vencimento` 2027-02-28.
  - `cartaoSemDiaTemVencimentoNulo`
  - `faturaMarcadaNoCartaoVemPagaComAData`; a mesma competência de outro cartão vem `paga = false`.
  - `semParcelasDevolveListaVaziaSemConsultarPagamentos`
  - `periodoInvertidoEhRecusado`: "O fim do período deve ser depois do início".
  - `periodoAcimaDe36MesesEhRecusado`: "Consulte no máximo 36 meses por vez".
  - `semPessoaEhRecusado`: "A pessoa é obrigatória".
  - `adminMarcaCartaoSemTerCompra`: chama `cartaoService.marcarFatura(id, NOV, dados)`.
  - `usuarioComumMarcaCartaoEmQueTemParcela`: igual, com `temParcelaNoCartao` verdadeiro.
  - `usuarioComumEmCartaoSemParcelaNoMesRecebe404`: `RecursoNaoEncontradoException`, "Fatura não encontrada", e nunca
    chama `marcarFatura`.
- [ ] **Passo 2:** `mvn -q test -Dtest=FaturaServiceTest`. Esperado: falha por asserção (crie antes as assinaturas
      vazias).
- [ ] **Passo 3: implementar.** `totaisPorCartaoEMesComVencimento` vira `totaisPorCartaoEMes`, sem o filtro
      `diaVencimento IS NOT NULL`. `pagamentos` usa `findAllByIdCartaoIdInAndIdCompetenciaBetween`.
      `temParcelaNoCartao` usa uma consulta `exists` por intervalo de datas. O corpo do `PUT` reaproveita
      `CartaoDtos.SituacaoDaFaturaInput`, com `@Valid` na interface `FaturaControllerDoc`.
- [ ] **Passo 4: contrato e acesso (vermelho, depois verde).**
  - `ContratoEndpointsTest`: JSON do `GET` com os 7 campos; `de` inválido dá 400; `PUT` sem `paga` dá 400 com "Informe se
    a fatura está paga"; `PUT` válido devolve `paga` e `dataPagamento`.
  - `AcessoDeOutraPessoaTest`: `GET` com `pessoaId` de outra pessoa dá 403.
  - `SecurityConfigTest`: sem login, 401; usuário comum passa em `/v1/faturas/...` e continua com 403 em
    `/v1/cartoes/...`.
- [ ] **Passo 5: e2e da API.** Em `CasaApiE2ETest`, `faturaMarcadaEmFinancasApareceEmCartoes`: marca pelo
      `PUT /v1/faturas/2031/2/cartoes/{id}` e lê `paga = true` em `GET /v1/cartoes/{id}/faturas`; desmarca em Cartões e lê
      `false` em `GET /v1/faturas`. Ajuste `rendaEFaturaGravamAtualizamEApagamPelaChaveDePessoaEMes` para só a renda, com
      o nome `rendaGravaAtualizaEApagaPelaChaveDePessoaEMes`.
- [ ] **Passo 6:** `mvn -q clean test`. Esperado: tudo passa (a agenda é ajustada na Tarefa 2; faça as duas antes deste
      passo se ela não compilar).

### Tarefa 2: agenda e Telegram leem a marcação por cartão

**Files:** Modify `agenda/FontesDaAgenda.java`; Test `agenda/FontesDaAgendaTest.java`

**Interfaces:** consome `FaturaService.doPeriodo`. `FontesDaAgenda` deixa de receber `CompraService`.

- [ ] **Passo 1: testes (vermelho).**
  - `faturaPagaDeUmCartaoNaoConcluiADoOutro`: dois cartões em 2026-12, só um pago; `concluido` é `true` em um e `false`
    no outro.
  - `cartaoSemVencimentoFicaForaDaAgenda`
  - `faturaZeradaOuNegativaFicaForaDaAgenda`
  - Os testes de vencimento e de chave que já existem continuam, agora com o mock de `doPeriodo`.
- [ ] **Passo 2: implementar.** Título, chave e link dos itens não mudam.
- [ ] **Passo 3:** `mvn -q test -Dtest='FontesDaAgendaTest,AlertasDaAgenda*'`. Esperado: passa.

### Tarefa 3: migration que aproveita o que já foi marcado

**Files:** Create `src/main/resources/db/migration/V34__fatura_paga_por_cartao.sql`; Modify
`src/test/resources/e2e/estrutura.sql`, `README.md` (tabela de migrations); Test `e2e/CasaApiE2ETest.java`

- [ ] **Passo 1: script.**

```sql
SET LOCAL lock_timeout = '5s';

INSERT INTO public.cartao_fatura_paga (cartao_id, competencia, data_pagamento)
SELECT c.cartao_id, fp.competencia, min(fp.data_pagamento)
FROM public.fatura_paga fp
JOIN public.compra c ON c.pessoa_id = fp.pessoa_id
JOIN public.compra_parcela cp ON cp.compra_id = c.id
    AND cp.data >= fp.competencia AND cp.data < fp.competencia + interval '1 month'
WHERE c.cartao_id IS NOT NULL
GROUP BY c.cartao_id, fp.competencia
ON CONFLICT (cartao_id, competencia) DO NOTHING;
```

- [ ] **Passo 2: teste no PostgreSQL do e2e**, `migrationMarcaOsCartoesDaPessoaNoMes`: com `JdbcTemplate`, cria uma
      `fatura_paga` do mês de uma compra de teste, roda o arquivo duas vezes numa transação e confere uma linha só, com a
      mesma data; cartão sem parcela no mês não entra; data que já existia não muda. Com duas pessoas no mesmo cartão, vale
      a data mais antiga. Desfaz no fim.
- [ ] **Passo 3: README.** Roda **antes** do deploy da API. `fatura_paga` fica sem uso, para permitir voltar a versão.
- [ ] **Passo 4:** `mvn -q test -Dtest=MigrationsTest` e `bash e2e/rodar.sh`. Esperado: tudo passa.
- [ ] **Passo 5: imagem para o e2e do front.** O `e2e/rodar.sh` do front usa a imagem local `casa-api`, a mesma tag da
      produção. Guarde a atual com `docker tag casa-api casa-api:antes-avisos` e rode `docker compose build` na casa-api,
      **sem** `up`: o container no ar continua na versão antiga até o deploy.

### Tarefa 4: front lê faturas por cartão e mostra uma linha para cada

**Files** (em `/opt/projetos/casa/src`): Modify `types/contas.ts`, `config/urls.ts`, `services/contas.ts`,
`lib/financas/{dadosDoMes,tiposDaVisao,visaoMensal,financiamentosDaVisao,lancamentosDoMes}.ts`,
`hooks/{useAcoesDoMes,useFinancasHome}.ts`, `contexts/GestaoFinanceiraContext.tsx`,
`views/GestaoFinanceira/{index,CelulasDasContas,ContasTable}.tsx`, `views/GestaoFinanceira/contas.ts`,
`test/fabricas.ts`; Test `visaoMensal.test.ts`, `contas.test.ts`, `e2e/testes/painel-do-mes.spec.ts`

**Interfaces produzidas:**

```ts
interface Fatura { cartaoId: string; cartao: string; competencia: Competencia; vencimento: string | null;
  total: number; paga: boolean; dataPagamento: string | null }
faturaService.listar(pessoaId: number, de: Competencia, ate: Competencia): Promise<Fatura[]>
faturaService.marcar(f: Pick<Fatura, 'cartaoId' | 'competencia'>, paga: boolean, dataPagamento?: string)
  : Promise<{ paga: boolean; dataPagamento: string | null }>
// DadosDoMes e EntradaVisao: `faturas: Fatura[]` no lugar de `faturaPaga`
// LinhaConta: ganha `fatura: Fatura | null`; a situação 'cartao' deixa de existir
// VisaoMensal.qtdContas continua contando só contas
fatura(campos?: Partial<Fatura>): Fatura // test/fabricas.ts
```

- [ ] **Passo 1: testes da visão (vermelho).**
  - Dois cartões geram duas linhas, com `chave` `fatura-{cartaoId}-{competencia}`, `descricao` "Fatura CARTAO AZUL" e o
    vencimento de cada uma.
  - Fatura vencida e não paga tem `situacao` `atrasada`; paga, `paga`.
  - Cartão sem vencimento: `vencimento` nulo, `situacao` `pendente` até o último dia do mês e `atrasada` depois; detalhe
    termina em "sem vencimento".
  - Fatura com total 0 ou negativo não vira linha. `totalMes` e `cartaoMes` não mudam.
  - `aPagar` soma só as faturas não pagas; `qtdAPagar` conta cada uma; `proximoVencimento` considera fatura.
  - `linhas` em ordem de vencimento, com as sem vencimento no fim.
- [ ] **Passo 2: implementar.** `carregarDadosDoMes` busca as faturas do mês sem `catch`: falhar mostra o erro da tela, em
      vez de "não paga". `onAlternarFatura` passa a receber `(fatura: Fatura)`. A marcação é otimista e volta se falhar,
      como hoje.
- [ ] **Passo 3:** em `painel-do-mes.spec.ts`, o falso de `/v1/faturas` devolve lista. Rode
      `npm test && npm run typecheck`. Esperado: passa.

### Tarefa 5: regras das pendências e dos avisos

**Files:** Create `src/lib/financas/pendencias.ts` e `pendencias.test.ts`, `src/lib/avisos/ar.ts` e `ar.test.ts`,
`src/lib/avisos/{crescimento,monitoramento,servidor}.test.ts`; Modify `src/lib/avisos/{financas,crescimento,monitoramento,
servidor}.ts`, `src/lib/avisos.ts`, `src/types/avisos.ts`, `src/hooks/{useAvisos,useFinancasHome}.ts`

**Interfaces produzidas:**

```ts
interface Pendencia { chave: string; tipo: 'conta' | 'fatura'; descricao: string; valor: number; vencimento: string;
  semVencimento: boolean; competencia: Competencia; alvo: { lancamentoId: string; contaId: string } | { cartaoId: string } }
pendenciasDe(lancamentos: Lancamento[], faturas: Fatura[]): Pendencia[]     // não pagas, valor > 0, por vencimento
atrasadasEm(pendencias: Pendencia[], hoje: string): Pendencia[]
periodoDasPendencias(hoje: Date): { de: Competencia; ate: Competencia }     // 12 meses antes até o mês seguinte
carregarPendencias(pessoaId: number, hoje: Date): Promise<Pendencia[]>
marcarPendencia(p: Pendencia, paga: boolean, dataPagamento?: string): Promise<void>
linkDaPendencia(p: Pendencia, pessoaId: number): string
// FinancasHome ganha `pendencias: Pendencia[]` e `pessoaId: number | null`
// InsightDia ganha `pendencia?: Pendencia`
// CriancaDoAviso ganha `vacinas: Compromisso[]` (tipo VACINA, atrasado)
avisosAr(ar: ArAgora | null): InsightDia[]
```

- [ ] **Passo 1: `pendencias.test.ts` (vermelho).** Em 22/12/2026 o período é `2025-12` a `2027-01`; em 05/01/2027,
      `2026-01` a `2027-02`. Conta de novembro não paga aparece em 1º/12. Conta que vence hoje não é atrasada. Fatura sem
      dia usa o último dia do mês (2027-02-28). Pagas, zeradas e negativas ficam fora. O link é
      `/gestao-financeira?ano=2026&mes=11&pessoa=7`.
- [ ] **Passo 2: `financas.test.ts` (vermelho).** Os testes atuais passam a usar `pendencias`. Novos:
  - Fatura que vence dia 28 não é urgente no dia 20; é urgente no dia 27. Fatura vencida dia 5 é urgente no dia 6.
  - 2 contas e 1 fatura atrasadas: 3 avisos, cada um com `pendencia` e o link do seu mês.
  - 9 atrasadas: um aviso, "9 atrasadas: R$ 7.140", sem `pendencia`, com link do mês da mais antiga.
  - `estado: 'erro'`: aviso `financas-indisponivel`, "Não foi possível conferir as contas", urgente.
- [ ] **Passo 3: outros avisos (vermelho).**
  - Vacina: 21 doses atrasadas viram "Ana: 21 vacinas atrasadas", urgente, link `/crescimento?c={id}&aba=vacinas`; uma só
    usa o nome da vacina; nenhuma, sem aviso. Consulta vai para `aba=diario` e medida para `aba=curvas`.
  - Ar: `COMPRESSOR_NO_MAXIMO` é urgente; `AJUSTE_BAIXO` e `SEM_LEITURA` são acompanhamento; link `/ar-condicionado`.
  - Passagem: rota de 25% com queda de 12% não avisa; com 25%, avisa; no preço-alvo, avisa "no alvo"; rota pausada não
    avisa; continuam as 5 buscas mínimas para a regra da média.
  - Servidor vai para `?aba=sistema` e internet para `?aba=internet`.
- [ ] **Passo 4: implementar.** `useAvisos` busca também `crescimentoApi.agenda(id)` por criança e, se admin,
      `arCondicionadoService.agora()`; cada fonte falha sozinha. `useFinancasHome` carrega as pendências junto.
- [ ] **Passo 5:** `npm test && npm run typecheck`. Esperado: passa.

### Tarefa 6: faixa de atrasados e selo do financiamento em Finanças

**Files:** Create `src/hooks/usePendencias.ts`, `src/views/GestaoFinanceira/{FaixaDeAtrasados.tsx,atrasados.ts,
atrasados.test.ts}`, `e2e/testes/atrasados.spec.ts`; Modify `views/GestaoFinanceira/{index,Financiamentos}.tsx`,
`views/GestaoFinanceira/financiamentos.ts` e o teste dele

**Interfaces produzidas:**

```ts
usePendencias(pessoaId: number | null, versao: number): { atrasadas: Pendencia[]; erro: string | null }
agruparPorMes(p: Pendencia[]): { competencia: Competencia; titulo: string; itens: Pendencia[] }[]
marcarTodas(p: Pendencia[], marcar: typeof marcarPendencia): Promise<{ marcadas: number; falharam: number }>
andamentoDoFinanciamento(f: Financiamento, parcelasAtrasadas: number)
```

- [ ] **Passo 1: Vitest (vermelho).** Grupos por mês, do mais antigo ao mais novo, "Novembro de 2026". `marcarTodas` manda
      um pedido por vez, com `vencimento` como data; com 1 falha em 3, devolve `{ marcadas: 2, falharam: 1 }` e tenta
      todas. Selo: 1 dá "1 parcela atrasada" e 2 dá "2 parcelas atrasadas", tom `error`, mesmo com mais da metade paga ou
      na última parcela; 0 mantém os textos atuais.
- [ ] **Passo 2: implementar.** A faixa fica entre os filtros e o resumo, com `role="region"` e nome "Contas atrasadas".
      Fechada mostra "9 atrasadas: R$ 7.140" e "Ver"; aberta, os grupos com "Marcar como paga" e "Ver mês", e
      "Marcar todas como pagas" com `ConfirmDialog`: "Marcar 9 contas e faturas (R$ 7.140) como pagas? A data do pagamento
      será o vencimento de cada uma." Sem atraso, não aparece. Se a leitura falhar, `AvisoErro` com "Não foi possível
      conferir os atrasados.".
- [ ] **Passo 3: e2e, celular e computador** (contas criadas pela API de teste, pessoa própria por projeto):
      a faixa aparece com o mês seguinte aberto e com um mês antigo aberto; "Ver mês" muda ano e mês na URL; trocar a pessoa
      troca a faixa; "Marcar todas" esvazia a faixa e as contas ficam "Paga"; com um `PATCH` falhando, a tela mostra
      "2 marcadas. 1 não foi salva: tente de novo.".
- [ ] **Passo 4:** `npm test` e `bash e2e/rodar.sh testes/atrasados.spec.ts`. Esperado: passa.

### Tarefa 7: marcar como paga no sino, com Desfazer

**Files:** Modify `src/components/Layout/Sino.tsx`, `src/contexts/{AvisosContext,GestaoFinanceiraContext}.tsx`,
`e2e/testes/{sino,inicio-contas}.spec.ts`

**Interfaces produzidas:** `AvisosContext` ganha `marcarComoPaga(p: Pendencia): Promise<void>` e
`versaoDosPagamentos: number` (sobe a cada marcação feita no sino). `GestaoFinanceiraContext` relê quando ela muda e
chama `recarregar` dos avisos depois de marcar conta ou fatura.

- [ ] **Passo 1: e2e (vermelho).**
  - Conta avisada sozinha tem o botão "Marcar {descrição} como paga"; tocar nele não sai da tela, e o aviso some.
  - "Desfazer" traz o aviso de volta e a conta volta a não paga.
  - `PATCH` com erro 500: o aviso volta e aparece a mensagem de erro.
  - Dois cliques seguidos geram um pedido só.
  - Com 4 ou mais, o aviso agrupado não tem botão e abre Finanças no mês do mais antigo.
  - Com Finanças aberta, marcar no sino muda a linha para "Paga"; marcar em Finanças tira o aviso do sino.
  - Fatura marcada em Finanças aparece como paga na tela Cartões.
  - Com Finanças aberta em janeiro, tocar no aviso de novembro muda a tela para novembro e para a pessoa do link (hoje
    `GestaoFinanceiraContext` só lê `ano`, `mes` e `pessoa` da URL ao abrir).
- [ ] **Passo 2: implementar.** O botão é irmão do `ListItemButton`, nunca filho, com altura mínima de 44 px no celular.
      O aviso some na hora e volta se a API recusar. "Desfazer" usa a ação do `notify`.
- [ ] **Passo 3:** `bash e2e/rodar.sh testes/sino.spec.ts testes/inicio-contas.spec.ts testes/cartoes.spec.ts`. Esperado:
      passa.

### Tarefa 8: conferência completa

- [ ] **Front:** `npm run check && npm test` e `npm run e2e`.
- [ ] **API:** `mvn -q clean test` e `bash e2e/rodar.sh`.
- [ ] Refazer a revisão visual de Início, Finanças, Cartões e sino, no celular e no computador.
- [ ] Conferir o desenho item a item e listar o que não foi verificado.

### Tarefa 9: commit e deploy (cada um só com o pedido do usuário)

- [ ] Um commit em cada projeto, com o hook rodando. Se ele bloquear, mostrar os pontos e parar.
- [ ] Deploy pela skill `deploy`: backup, migration V34 (`docker compose run --rm migrar`, rodada pelo usuário), API e
      front em seguida.
