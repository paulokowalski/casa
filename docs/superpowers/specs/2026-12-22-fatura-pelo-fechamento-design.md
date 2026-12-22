# Fatura pelo dia de fechamento: desenho

Data: 22/12/2026. Projetos: `casa` (front) e `casa-api`. Estado: aguardando aprovação.

## Por quê

A 1ª parcela de toda compra cai no mês seguinte ao da compra, qualquer que seja o cartão. Quando isso erra, a pessoa
muda a data da compra para ela entrar na outra fatura. O total fica certo, mas a data fica falsa, e o acerto depende de
alguém perceber.

## Objetivos

1. Lançar a compra com a data real e ela cair sozinha na fatura certa.
2. Ver a fatura antes de salvar e trocar quando o banco fugir do dia de sempre.
3. Todas as telas mostrarem a mesma fatura para a mesma compra.
4. Nenhuma compra já lançada mudar de fatura sozinha.

## Fora deste bloco

- Corrigir as datas antigas que foram ajustadas à mão: o sistema não tem como saber a data real.
- Fechamento diferente em cada mês, importar fatura do banco e avisar que a fatura escolhida já está paga.
- Limite do cartão e "melhor dia de compra".

## Abordagens

- **A. Fatura calculada, com troca (escolhida pelo usuário).** O cartão tem o dia de fechamento, e a compra guarda a
  fatura da 1ª parcela. É a maior: migration, API e front.
- B. Só calculada. Um campo a menos, mas quando o banco foge do dia só resta mudar a data de novo.
- C. Só escolher a fatura, sem fechamento. Menor, mas a pessoa confere a fatura em toda compra.

## A regra

Vale quando o cartão tem fechamento e vencimento. Sem um dos dois, a 1ª parcela cai no mês seguinte, como hoje.

1. **Quando fecha:** compra antes do dia de fechamento entra na fatura que fecha no mês da compra. No próprio dia ou
   depois, na que fecha no mês seguinte. Em mês mais curto, o fechamento é no último dia.
2. **Quando vence:** se o dia de vencimento é maior que o de fechamento, a fatura vence no mês em que fecha. Se é menor
   ou igual, vence no mês seguinte.

A fatura leva o nome do mês em que vence, como já é hoje.

| Fecha | Vence | Compra | Fatura         |
| ----- | ----- | ------ | -------------- |
| 25    | 5     | 24/12  | janeiro        |
| 25    | 5     | 25/12  | fevereiro      |
| 25    | 5     | 27/12  | fevereiro      |
| 3     | 10    | 02/12  | dezembro       |
| 3     | 10    | 03/12  | janeiro        |
| 31    | 10    | 28/02  | abril          |
| vazio | 10    | 27/12  | janeiro (hoje) |

As outras parcelas seguem mês a mês a partir da primeira. O dia guardado em cada parcela continua o da compra, ou o
último do mês quando ele não existe.

## Banco

Uma migration, `V35`, que roda **antes** do deploy da API:

- `tipo_lancamento.dia_fechamento`: opcional, de 1 a 31.
- `compra.primeira_fatura`: o dia 1 do mês da 1ª fatura. É preenchida nas compras existentes com o mês da parcela 1 que
  já está gravada. Nenhuma parcela é alterada.

A coluna aceita vazio, e a API lê vazio como "mês seguinte ao da compra". Isso cobre uma compra lançada entre a
migration e o deploy e permite voltar à versão anterior. Torná-la obrigatória fica para outra entrega.

## API

- **Cartões** (`/v1/cartoes`, só admin): `diaFechamento` na entrada e na saída.
- **`GET /v1/filtros/tipos-lancamento`:** passa a trazer `diaFechamento` e `diaVencimento`. O formulário precisa deles, e
  usuário comum não acessa `/v1/cartoes`.
- **Compra, entrada:** `primeiraFatura` (`aaaa-mm`), opcional.
  - Compra nova: vazia, a API calcula.
  - Edição: vazia, mantém a guardada; se a data ou o cartão mudou, calcula.
  - Informada: vale do mês da compra até 3 meses depois. A fatura já guardada também é
    aceita se a data não mudou, mesmo com outro cartão.
- **Compra e parcela, saída:** `primeiraFatura` nos registros de compra e nas parcelas do mês.
- Compra dividida entre pessoas: todas as partes na mesma fatura.
- Faturas, agenda, Telegram e totais não mudam: já leem o mês da parcela.

## Telas

**Cartões:** campo "Dia de fechamento da fatura", opcional, ao lado do vencimento. O cartão mostra "Fecha dia 25 · Vence
dia 5". Se só o fechamento estiver preenchido, o formulário avisa que falta o vencimento para o cálculo valer. Mudar o
dia vale só para compras novas; o texto do campo diz isso.

**Compra:** campo "Fatura" logo depois do cartão.

```
Data da compra   27/12/2026
Cartão           NUBANK
Fatura           [ Fevereiro de 2027 ▾ ]
                 Pelo fechamento no dia 25
```

- As opções vão do mês da compra até 3 meses depois, mais a fatura guardada, se for outra.
- Mudar a data ou o cartão recalcula, mesmo que a fatura tenha sido trocada à mão. O texto de ajuda diz de onde ela
  veio: "Pelo fechamento no dia 25", "Mês seguinte: cartão sem fechamento" ou "Escolhida por você".
- Ao abrir uma compra existente, aparece a fatura guardada. Mudar nome, valor, categoria ou pessoa não mexe nela.
- Depois de salvar, a mensagem diz a fatura: "Transação cadastrada na fatura de fevereiro de 2027". A compra pode cair
  num mês diferente do que está aberto.

**Onde o front refaz a conta hoje** passa a usar a fatura guardada: previsão dos próximos meses, "Impacto no seu
orçamento", extrato da compra, parcelas pagas sugeridas e resumo do cancelamento. No impacto, a sugestão deixa de dizer
"comprando em março" e passa a dizer "com a 1ª parcela na fatura de abril".

**Cancelar e reverter** mandam a fatura guardada, então a compra não sai do lugar. O estorno é uma compra nova e segue a
regra pela data dele.

**Não muda:** compra parecida com assinatura e gasto por dia da semana continuam pela data da compra.

## A regra em dois lugares

O front calcula para mostrar na hora, e a API calcula quando ninguém informou. O formulário sempre envia a fatura que
está na tela, então vale o que a pessoa viu. A tabela de casos acima vira teste nos dois projetos.

## Testes

- **Regra (Vitest e JUnit):** a tabela inteira, virada de ano, fevereiro e ano bissexto, fechamento igual ao vencimento
  e cartão sem um dos dias.
- **API:** edição que mantém e que recalcula, fatura fora do intervalo, compra sem fatura guardada, compra dividida,
  cancelar e reverter, usuário comum lendo os dias do cartão e a migration com compras existentes.
- **Front (Vitest):** cada ponto que refazia a conta, com fatura no mesmo mês, no seguinte e dois meses depois.
- **Playwright (celular e computador):** cadastrar o fechamento, lançar a compra e vê-la na fatura certa, trocar a
  fatura à mão e editar o nome de uma compra antiga sem ela mudar de mês.

## Ordem para pôr no ar

Migration, API e front. Nada muda até alguém preencher o fechamento de um cartão. Depois disso, é preciso parar de
ajustar a data à mão, senão a compra é deslocada duas vezes.

## Decisões minhas, para conferir

- Compra no próprio dia do fechamento vai para a fatura seguinte.
- Fechamento é opcional, e mudar o dia não mexe em compras já lançadas.
- Mudar a data ou o cartão recalcula a fatura, inclusive em compra antiga e em fatura escolhida à mão.
- A fatura pode ser escolhida do mês da compra até 3 meses depois.
