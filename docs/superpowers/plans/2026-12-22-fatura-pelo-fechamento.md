# Fatura pelo dia de fechamento: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking. Não use subagentes nem revisores avulsos: a revisão é a do hook.

**Goal:** a compra lançada com a data real cai sozinha na fatura certa, e a pessoa vê e pode trocar a fatura antes de
salvar.

**Architecture:** o cartão ganha `dia_fechamento`, e a compra guarda `primeira_fatura`. A API calcula quando ninguém
informa e gera as parcelas a partir dela. O front calcula para mostrar na hora, envia o que está na tela e, em todo lugar
que refazia a conta do "mês seguinte", passa a ler a fatura guardada.

**Tech Stack:** Java 25, Spring Boot, JPA, PostgreSQL 18, Flyway; React 19, TypeScript, MUI 9, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-fatura-pelo-fechamento-design.md`

## Global Constraints

- Java segue a skill `especialista-java`; React segue `especialista-react`. TDD: ver cada teste falhar antes do código.
- Sem comentários novos no código. Sem dependência nova. Nomes em português. Dados de teste claramente fictícios.
- Nunca ler nem alterar dados de produção. A migration é escrita e testada aqui; o usuário aplica.
- **Um commit só por projeto, no fim (Tarefa 8)**, e só depois de o usuário pedir. As outras tarefas terminam com os
  testes passando, sem commit.
- Fatura na API e no front é texto `aaaa-mm`, com o mês em que vence. No banco, o dia 1 desse mês.
- Compra no dia do fechamento vai para a fatura seguinte. Vencimento menor ou igual ao fechamento: mês seguinte ao que
  fecha. Sem um dos dois dias: mês seguinte ao da compra.
- Fatura informada: do mês da compra até 3 meses depois. A que já estava guardada é aceita
  se a data não mudou, mesmo com outro cartão.

**Tabela de casos**, usada como teste parametrizado nos dois projetos (Tarefas 1 e 3):

| Fecha | Vence | Compra     | Fatura  |
| ----- | ----- | ---------- | ------- |
| 25    | 5     | 2026-12-24 | 2027-01 |
| 25    | 5     | 2026-12-25 | 2027-02 |
| 25    | 5     | 2026-12-27 | 2027-02 |
| 3     | 10    | 2026-12-02 | 2026-12 |
| 3     | 10    | 2026-12-03 | 2027-01 |
| 10    | 10    | 2026-12-09 | 2027-01 |
| 31    | 10    | 2027-02-27 | 2027-03 |
| 31    | 10    | 2027-02-28 | 2027-04 |
| 31    | 10    | 2028-02-28 | 2028-03 |
| 31    | 10    | 2028-02-29 | 2028-04 |
| vazio | 10    | 2026-12-27 | 2027-01 |
| 25    | vazio | 2026-12-27 | 2027-01 |

## Review Focus

- Compra antiga, com a data ajustada à mão, em cartão que acabou de ganhar fechamento: mudar o nome ou a categoria não
  pode movê-la (Tarefas 2, 6 e 7).
- Cancelar ou reverter depois de preencher o fechamento: as parcelas pagas continuam nos mesmos meses (Tarefas 1 e 6).
- Aplicativo antigo ainda aberto no celular, que não envia a fatura: a API calcula na compra nova e mantém na edição
  (Tarefa 2).
- Apagar a data para digitar outra: o campo "Fatura" não pode ficar vazio nem quebrar a tela (Tarefa 6).
- Usuário comum no formulário: recebe os dias do cartão sem acessar `/v1/cartoes` (Tarefa 2).

---

### Tarefa 1: banco e regra na API

**Files** (em `/opt/projetos/casa-api`, pacote `com.kowalski.casaapi`):

- Create: `src/main/resources/db/migration/V35__fatura_pelo_fechamento.sql`, `compra/PrimeiraFatura.java`
- Modify: `compra/{TipoLancamento,Compra,DadosDaCompra}.java`, `src/test/resources/e2e/estrutura.sql`, `README.md`
  (tabela das migrations)
- Test: `compra/PrimeiraFaturaTest` (novo), `compra/CompraTest`, `MigrationsTest`

**Interfaces produzidas:**

```java
final class PrimeiraFatura {
    static YearMonth calcular(LocalDate dataCompra, Integer diaFechamento, Integer diaVencimento)
}
// TipoLancamento
static TipoLancamento novo(String nome, Integer diaFechamento, Integer diaVencimento)
void alterar(String nome, Integer diaFechamento, Integer diaVencimento)
YearMonth primeiraFaturaDe(LocalDate dataCompra)
// DadosDaCompra: novo último componente, nulo quando ninguém informou
YearMonth primeiraFatura
// Compra
YearMonth getPrimeiraFatura()   // a guardada; se vazia, o mês seguinte ao da compra
```

- [ ] **Passo 1: teste da regra (vermelho).** `PrimeiraFaturaTest.calculaAFaturaPelosDiasDoCartao`, parametrizado com a
      tabela de casos.
- [ ] **Passo 2:** `mvn -q test -Dtest=PrimeiraFaturaTest`. Esperado: falha na asserção (deixe antes só a assinatura).
- [ ] **Passo 3: implementar `PrimeiraFatura.calcular`.** O dia de fechamento é limitado ao tamanho do mês da compra. Rode
      de novo. Esperado: 12 casos passando.
- [ ] **Passo 4: testes da compra (vermelho).** Em `CompraTest`:
  - `parcelasSeguemAPrimeiraFatura`: compra de 2026-12-27 em 3x, fecha 25 e vence 5, gera parcelas em 2027-02-27,
    2027-03-27 e 2027-04-27.
  - `parcelaEmMesMaisCurtoFicaNoUltimoDia`: compra de 2027-01-31 com fatura 2027-02 gera 2027-02-28 e 2027-03-31.
  - `faturaInformadaValeMaisQueACalculada`
  - `editarSemMudarDataNemCartaoMantemAFatura`: compra em cartão sem fechamento; o cartão ganha fechamento 25 e
    vencimento 5; muda só o nome; as datas das parcelas são as mesmas.
  - `mudarADataRecalculaAFatura` e `mudarOCartaoRecalculaAFatura`
  - `faturaForaDoIntervaloEhRecusada`: um mês antes da compra e 4 meses depois lançam `RegraDeNegocioException` com "A
    fatura deve ser do mês da compra até 3 meses depois"; o mês da compra e 3 meses depois passam.
  - `faturaGuardadaForaDoIntervaloContinuaAceita`
  - `compraSemFaturaGuardadaUsaOMesSeguinte`
  - `cancelarEReverterMantemAPrimeiraFatura`
- [ ] **Passo 5: implementar em `Compra.alterar`.** Ordem: informada; senão, a guardada se data e cartão são os mesmos;
      senão, `cartao.primeiraFaturaDe(dataCompra)`. A comparação é feita antes de trocar os campos. Rode
      `mvn -q test -Dtest='CompraTest,PrimeiraFaturaTest'`. Esperado: tudo passa, inclusive os testes que já existiam.
- [ ] **Passo 6: migration.** `SET LOCAL lock_timeout = '5s';`, depois:
  - `ADD COLUMN IF NOT EXISTS dia_fechamento integer` em `tipo_lancamento`, com
    `tipo_lancamento_dia_fechamento_valido CHECK (dia_fechamento BETWEEN 1 AND 31)` num bloco `DO $$`, como na V24.
  - `ADD COLUMN IF NOT EXISTS primeira_fatura date` em `compra`.
  - `UPDATE` das compras com `primeira_fatura IS NULL`, com o mês (`date_trunc`) da parcela de `numero = 1`.
  - `compra_primeira_fatura_dia_um CHECK (extract(day from primeira_fatura) = 1)` num bloco `DO $$`.
- [ ] **Passo 7: `estrutura.sql` e README.** As mesmas colunas e regras no fim do `estrutura.sql`; linha da V35 na tabela,
      com "**Antes** do deploy da API".
- [ ] **Passo 8: conferir a migration num PostgreSQL 18 de teste, em container próprio.** Estrutura sem a V35, `dados.sql`,
      uma compra com a parcela 1 fora do mês seguinte e o script duas vezes. Esperado: `primeira_fatura` igual ao mês da
      parcela 1 em todas, nenhuma linha de `compra_parcela` alterada e a segunda vez sem erro. Apague o container no fim.
- [ ] **Passo 9:** `mvn -q test -Dtest=MigrationsTest`. Esperado: passa.

### Tarefa 2: contrato da API

**Files** (mesmo projeto):

- Create: `filtro/TipoDeLancamentoResponse.java`
- Modify: `compra/{CartaoDtos,CartaoService,CompraInput,CompraService,CompraResponse,CompraParcelaResponse,CompraRegistroResponse,CompraRepository}.java`,
  `compra/CompraControllerDoc.java`, `filtro/{FiltroRepository,FiltroService,FiltroController,FiltroControllerDoc}.java`,
  `README.md` (rotas)
- Test: `compra/{CartaoDtosTest,CartaoServiceTest,CompraInputTest,CompraServiceTest,CompraResponseTest}`,
  `ContratoEndpointsTest`, `e2e/CasaApiE2ETest`

**Interfaces consumidas:** `DadosDaCompra.primeiraFatura`, `Compra.getPrimeiraFatura()`, `TipoLancamento` (Tarefa 1).

**Interfaces produzidas (JSON):**

```
CartaoInput / CartaoResponse:  + diaFechamento: number | null
GET /v1/filtros/tipos-lancamento: [{ codigo, descricao, diaFechamento, diaVencimento }]
CompraInput:                   + primeiraFatura: "aaaa-mm" | ausente
CompraRegistroResponse:        + primeiraFatura: "aaaa-mm"
CompraParcelaResponse:         + primeiraFatura: "aaaa-mm"
```

- [ ] **Passo 1: testes (vermelho).**
  - `CartaoDtosTest`: fechamento 1 e 31 aceitos, 0 e 32 recusados com "O dia de fechamento vai de 1 a 31", vazio aceito.
  - `CartaoServiceTest`: criar e atualizar gravam o fechamento e o devolvem.
  - `CompraInputTest`: `comNomePessoaEValor` e `paraDados` levam a fatura; todas as partes da divisão têm a mesma.
  - `CompraServiceTest`: compra nova sem fatura calcula; edição sem fatura e sem mudar data nem cartão mantém.
  - `CompraResponseTest`: a parcela traz a `primeiraFatura` da compra, e a compra sem fatura guardada traz o mês seguinte.
  - `ContratoEndpointsTest`: os campos novos, e fatura em formato errado (`2027/02`) responde 400.
- [ ] **Passo 2: implementar.** `CompraRegistroResponse` recebe o `LocalDate` da consulta num segundo construtor e aplica
      o mesmo "vazia, mês seguinte" de `Compra`. `tipos-lancamento` mantém a ordem por nome. Documentação só nas
      interfaces `XxxControllerDoc`.
- [ ] **Passo 3:** `mvn -q clean test`. Esperado: nenhuma falha.
- [ ] **Passo 4: e2e da API.** Em `CasaApiE2ETest`, com cartão e compras criados no próprio teste:
  - `compraDepoisDoFechamentoCaiNaFaturaDeDoisMesesDepois`: aparece em `GET /v1/faturas` só no mês certo.
  - `editarONomeDeCompraAntigaNaoMudaAFaturaQuandoOCartaoGanhaFechamento`
  - `usuarioComumRecebeOsDiasDoCartaoNosTiposDeLancamento`, e continua com 403 em `/v1/cartoes`.
- [ ] **Passo 5:** `bash e2e/rodar.sh`. Esperado: nenhuma falha.

### Tarefa 3: imagem da API para o e2e e regra no front

**Files** (em `/opt/projetos/casa`):

- Create: `src/lib/financas/primeiraFatura.ts`, `src/lib/financas/primeiraFatura.test.ts`
- Modify: `src/types/{financas,cartoes}.ts`, `src/services/financas.ts`, `src/hooks/useFiltrosCompra.ts`,
  `src/test/fabricas.ts`

**Interfaces produzidas:**

```ts
// types/financas.ts
export interface TipoDeLancamento extends Item {
  diaFechamento: number | null;
  diaVencimento: number | null;
}
// Parcela e CompraRegistro: + primeiraFatura: string    CompraInput: + primeiraFatura: string
// types/cartoes.ts: Cartao e CartaoInput: + diaFechamento: number | null

// lib/financas/primeiraFatura.ts
export type DiasDoCartao = Pick<TipoDeLancamento, 'diaFechamento' | 'diaVencimento'>;
export function calcularPrimeiraFatura(dataCompra: string, cartao: DiasDoCartao | undefined): string | null; // null: data inválida
export function idxDaFatura(fatura: string): number | null;
export function faturaDoIdx(idx: number): string;
export function opcoesDeFatura(dataCompra: string, atual: string): { valor: string; rotulo: string }[];
export function rotuloDaFatura(fatura: string): string; // "fevereiro de 2027"
```

- [ ] **Passo 1: gerar a imagem da API com o código novo.** Antes, guarde a atual com
      `docker tag casa-api:latest casa-api:antes-fechamento`; depois, `docker compose build` em `/opt/projetos/casa-api`.
      Não suba nada em produção.
- [ ] **Passo 2: testes (vermelho).** A tabela de casos inteira; data vazia devolve `null`; cartão `undefined` usa o mês
      seguinte; `idxDaFatura('2027-02')` e `faturaDoIdx` são inversas na virada do ano; `opcoesDeFatura` traz 4 meses a
      partir da compra e acrescenta a atual, em ordem, quando ela está fora deles.
- [ ] **Passo 3: implementar** e rodar `npx vitest run src/lib/financas/primeiraFatura.test.ts`. Esperado: passa.
- [ ] **Passo 4: tipos, serviço e fábricas.** `normalizar` envia `primeiraFatura`; `filtrosService.tiposLancamento`
      devolve `TipoDeLancamento[]`; `parcela()` da fábrica ganha `primeiraFatura: '2026-02'`, coerente com a data
      2026-01-15. O `typecheck` só fecha no fim da Tarefa 6.

### Tarefa 4: front lê a fatura guardada

**Files:** `src/lib/financas/{parcelas,extratoCompra,transacao}.ts`, `src/lib/financas/analise/{projecao,simulacao,tipos}.ts`
e os testes de cada um; `src/views/GestaoCartao/Transacoes/ImpactoCompra.tsx`; `src/views/GestaoCartao/index.tsx`

**Interfaces consumidas:** Tarefa 3. **Interfaces produzidas:**

```ts
parcelasVencidasAte(primeiraFatura: string, numeroParcelas: number, ateIdx: number): number
dataDaParcela(dataCompra: string, primeiraFatura: string, numero: number): string
simularCompra(analise, valor, numeroParcelas, primeiraFatura: string, orcamento): Simulacao | null
Simulacao.sugestao: { faturaIdx: number; nomes: string[] } | null
```

- [ ] **Passo 1: testes (vermelho).** Para cada função, três casos: fatura no mês da compra, no seguinte e dois meses
      depois.
  - `projetar`: compra de 2026-12-27 com fatura 2027-02 em 2x pesa em fevereiro e março, e o término é março.
  - `montarExtratoCompra`: mesma compra, parcela 1 em `2027-02-27`; compra do dia 31 cai no último dia do mês curto.
  - `parcelasVencidasAte('2027-02', 10, março de 2027)` é 2; antes da primeira fatura é 0; nunca passa do total.
  - `simularCompra`: `primeiraIdx` é o da fatura, e a sugestão aponta a fatura em que a parcela cabe.
  - `montarCancelamento` e `montarReversao` devolvem a `primeiraFatura` da parcela.
- [ ] **Passo 2: implementar** e rodar `npx vitest run src/lib/financas`. Esperado: passa. `gastos.ts` não muda.
- [ ] **Passo 3: texto da sugestão.** Em `ImpactoCompra`: "Sugestão: com a 1ª parcela na fatura de **abril/2027**[, depois
      que terminarem X], a parcela cabe no espaço liberado sem aumentar seu comprometimento."

### Tarefa 5: fechamento na tela Cartões

**Files:** `src/views/Cartoes/{FormularioDoCartao,CartaoVisual}.tsx`, `src/views/Cartoes/cartoes.ts`, `cartoes.test.ts`

**Interfaces produzidas:**

```ts
diaDoCartao(texto: string): { dia: number | null; valido: boolean }   // substitui diaDoVencimento
textoDosDias(c: Pick<Cartao, 'diaFechamento' | 'diaVencimento'>): string
ajudaDoFechamento(dia: { dia: number | null; valido: boolean }, diaVencimento: number | null): string
podeSalvar({ nome, diasValidos, ocupado }): boolean
```

- [ ] **Passo 1: testes (vermelho).** Textos exatos:
  - Os dois dias: "Fecha dia 25 · Vence dia 5". Só vencimento: "Vence dia 5". Nenhum: "Sem vencimento: fora da agenda".
    Só fechamento: "Fecha dia 25 · Sem vencimento: fora da agenda".
  - Ajuda: vazio, "Vazio: a 1ª parcela cai no mês seguinte ao da compra". Válido, "Compra a partir desse dia vai para a
    fatura seguinte. Vale só para compras novas". Sem vencimento, "Preencha também o vencimento para o cálculo valer".
    Inválido, "De 1 a 31".
- [ ] **Passo 2: implementar.** Campo "Dia de fechamento da fatura" antes do vencimento. Rode
      `npx vitest run src/views/Cartoes`. Esperado: passa.

### Tarefa 6: fatura no formulário da compra

**Files:** `src/lib/financas/transacao.ts` e teste; em `src/views/GestaoCartao/Transacoes/`: `useDadosDaCompra.ts`,
`CamposDaCompra.tsx`, `AbaDosDados.tsx`, `FormularioDaTransacao.tsx`, `CancelamentoParcelas.tsx`;
`src/views/GestaoCartao/index.tsx`

**Interfaces produzidas:**

```ts
export type OrigemDaFatura = 'guardada' | 'calculada' | 'escolhida';
// DadosDaCompra: + fatura: string; origemDaFatura: OrigemDaFatura
mudarDados<K extends keyof DadosDaCompra>(dados, campo: K, valor: DadosDaCompra[K], tipos: TipoDeLancamento[]): DadosDaCompra
ajudaDaFatura(dados: DadosDaCompra, cartao: DiasDoCartao | undefined): string
mensagemDeSalvo(edicao: boolean, fatura: string): string
estornoDaParcela(parcela, valor, data, tipoId, categoriaId, primeiraFatura: string): CompraInput
```

- [ ] **Passo 1: testes (vermelho).**
  - Compra nova já abre com a fatura do cartão padrão; compra existente abre com a guardada e origem `guardada`.
  - Mudar `data` ou `tipoId` recalcula e volta a origem para `calculada`, mesmo depois de `escolhida`. Mudar `fatura`
    marca `escolhida`. Mudar produto, valor, categoria, pessoas ou parcelas não mexe na fatura.
  - Data vazia mantém a fatura que estava, e `erroDosDados` devolve "Informe a data da compra."
  - Escolher de novo o mesmo cartão não recalcula.
  - Ajuda: "Pelo fechamento no dia 25", "Mês seguinte: cartão sem fechamento", "Mês seguinte: cartão sem vencimento",
    "Escolhida por você", "Fatura em que a compra já está".
  - Mensagem: "Transação cadastrada na fatura de fevereiro de 2027." e "Transação atualizada, na fatura de fevereiro de
    2027."
  - `compraDosDados` e `estornoDaParcela` enviam `primeiraFatura`.
- [ ] **Passo 2: implementar.** Campo "Fatura" (select) logo depois do cartão, com `opcoesDeFatura`. `simular` passa a
      receber a fatura. `CancelamentoParcelas` recebe `primeiraFatura` no lugar de `dataCompra` e a fatura do estorno
      calculada pela data dele e pelo cartão. A parcela `k` (de 0) cai em `idxDaFatura(primeiraFatura) + k`: confira o
      deslocamento de um mês nas linhas que usam `ini`.
- [ ] **Passo 3:** `npm run typecheck && npm run lint && npm run format:check && npm test`. Esperado: nenhuma falha.

### Tarefa 7: e2e da tela

**Files:** `e2e/testes/cartoes.spec.ts`, `e2e/testes/gestao-cartao.spec.ts`

Cada teste cria o próprio cartão com `unico()`, para celular e computador não se atrapalharem, e usa datas de 2031.

- [ ] **Passo 1: escrever os testes.**
  - `cartoes`: cadastrar fechamento 25 e vencimento 5 mostra "Fecha dia 25 · Vence dia 5"; só o fechamento mostra a ajuda
    que pede o vencimento.
  - `gestao-cartao`: compra de 27/03/2031 mostra "maio de 2031" no campo Fatura, a mensagem diz a mesma fatura e a compra
    aparece em maio, e não em abril.
  - `gestao-cartao`: trocar a fatura para abril mostra "Escolhida por você" e a compra aparece em abril; mudar a data
    depois recalcula.
  - `gestao-cartao`: compra em cartão sem fechamento; o cartão ganha fechamento; editar só o nome mantém o mês.
  - `gestao-cartao`: cancelar parcelas mantém o mês da 1ª parcela.
- [ ] **Passo 2:** `bash e2e/rodar.sh testes/cartoes.spec.ts testes/gestao-cartao.spec.ts --trace off`. Esperado: nenhuma
      falha. Para ver o vermelho, rode os testes novos antes de ligar o campo na Tarefa 6 ou quebre a regra numa cópia.
- [ ] **Passo 3: olhar as fotos** do formulário e do cartão no celular e no computador: campo com toque de 44 px, texto
      sem corte e sem rolagem para o lado.

### Tarefa 8: conferência final e entrega

- [ ] **Passo 1:** API: `mvn -q clean test` e `bash e2e/rodar.sh`. Front: `npm run check` e `bash e2e/rodar.sh` completo.
      Não rode dois e2e do front ao mesmo tempo.
- [ ] **Passo 2:** `git grep -n "dataCompra" -- src ':!*.test.ts'` no front. Esperado: nenhum uso restante calcula o mês da
      fatura; ficam só exibição, ordenação, `gastos.ts` e envio.
- [ ] **Passo 3:** reler o desenho e conferir cada item contra o código.
- [ ] **Passo 4:** mostrar o resultado ao usuário e pedir autorização para o commit. Com o sim: um commit na `casa-api` e
      depois um no `casa`, com o desenho e este plano. Se o hook bloquear, mostrar o ponto e esperar a decisão.
- [ ] **Passo 5:** passar a ordem do deploy: V35 (o usuário roda `docker compose run --rm migrar`), API e front.
