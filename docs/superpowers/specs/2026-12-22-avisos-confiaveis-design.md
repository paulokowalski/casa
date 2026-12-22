# Avisos confiáveis: desenho

Data: 22/12/2026. Projetos: `casa` (front) e `casa-api`. Estado: aguardando aprovação.

## Por quê

O sino deixa passar o que mais importa. Com dados de teste, contas sem pagar desde outubro só apareceram a partir de
dezembro, e 21 vacinas atrasadas não geraram aviso. A fatura do cartão tem duas marcações de "paga" que não se falam, e
o sino a trata como urgente sempre no dia 20.

## Objetivos

1. Nada vencido some do sino por causa da virada do mês.
2. Fatura paga tem uma marcação só, por cartão e mês, com o vencimento de cada cartão.
3. Cada aviso abre no lugar onde se resolve o problema.
4. Conta e fatura avisadas sozinhas podem ser marcadas como pagas no próprio sino.

## Fora deste bloco

Adiar ou dispensar aviso, Telegram cobrar atrasos, dia de fechamento do cartão, 50/30/20 por categoria e os ajustes
visuais das telas. Não volta nada do que foi removido em 22/12 (Resumo do dia, Saúde financeira, Onde economizar).

## Abordagens

**Fatura paga**

- **A. Por cartão e mês (escolhida pelo usuário).** A fatura é uma conta só no banco. Num cartão dividido, a marcação de
  uma pessoa vale para todas.
- B. Por pessoa e cartão. Cada um marca a sua parte; mais cliques e uma tabela nova.
- C. Só corrigir o vencimento. Deixa as duas marcações separadas.

**Onde ficam as regras dos avisos:** continuam no front (`src/lib/avisos`), que já tem os dados e os testes. Levar para a
API só se pagaria se o Telegram também fosse cobrar atrasos.

## Fatura por cartão

**API**

- `GET /v1/faturas?pessoaId=&de=aaaa-mm&ate=aaaa-mm`: uma linha por cartão e mês em que a pessoa tem parcela, com
  cartão, competência, vencimento (nulo se o cartão não tem dia), total da pessoa, paga e data do pagamento.
- `PUT /v1/faturas/{ano}/{mes}/cartoes/{cartaoId}`: marca ou desmarca. Admin marca qualquer uma; usuário comum, só a do
  cartão em que tem parcela naquele mês (senão, 404).
- As duas usam `cartao_fatura_paga`, a mesma tabela da tela Cartões, e a gravação de `CartaoService.marcarFatura`.
- Saem `GET` e `PUT /v1/faturas/{ano}/{mes}` por pessoa.
- `FontesDaAgenda` passa a ler o pagamento por cartão. Marcar em qualquer tela para o alerta do Telegram.

**Migration** (o usuário roda): para cada `fatura_paga` (pessoa, mês), insere em `cartao_fatura_paga` os cartões em que
a pessoa tinha parcela naquele mês, com a mesma data e `ON CONFLICT DO NOTHING`. Se duas pessoas marcaram, vale a data
mais antiga. A tabela `fatura_paga` fica, sem uso, para permitir voltar a versão; é apagada em outra entrega. Roda antes
do deploy da API.

**Finanças:** a linha "Fatura do cartão" vira uma linha por cartão, com valor, vencimento e situação iguais aos das
contas (atrasada, vence hoje, pendente). Os totais do mês não mudam. Fatura com total zero ou negativo não pede
pagamento.

## Contas e faturas atrasadas

- Atrasado = não pago e vencido, nos últimos 12 meses. A janela já é carregada para as contas; para as faturas, é uma
  chamada nova com o mesmo período.
- Cartão sem dia de vencimento: conta como vencendo no último dia do mês, e a tela mostra "sem vencimento".
- **Sino:** até 3 atrasados, um aviso para cada; acima disso, um só com quantidade e total. Faturas entram junto com as
  contas, com as mesmas regras (atrasada ou vence até amanhã: urgente; em até 3 dias: outros avisos). Sai o dia 20 fixo.
- **Faixa em Finanças:** aparece no topo, em qualquer mês aberto, se a pessoa escolhida tem atraso: "9 atrasadas:
  R$ 7.140". Abre a lista por mês, com "Marcar como paga" em cada uma e "Ver mês".
- **Marcar todas como pagas:** dentro da faixa, com confirmação que mostra quantidade e total. Usa o vencimento de cada
  uma como data do pagamento. Se alguma falhar, as outras ficam marcadas e a tela diz quantas faltaram.
- **Financiamento:** o selo mostra "2 parcelas atrasadas" (vermelho) no lugar de "Em dia", "Mais da metade" ou "Termina
  agora" enquanto houver atraso.

## Outros avisos

| Aviso                              | Regra                                                                         | Abre em                                            |
| ---------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------- |
| Vacina atrasada                    | Uma linha por criança, com a quantidade e a mais antiga; urgente              | `/crescimento?c={id}&aba=vacinas`                  |
| Consulta                           | Igual a hoje                                                                  | `/crescimento?c={id}&aba=diario`                   |
| Medida fora do esperado            | Igual a hoje                                                                  | `/crescimento?c={id}&aba=curvas`                   |
| Ar no máximo                       | Alerta que a API já calcula; urgente, só admin                                | `/ar-condicionado`                                 |
| Ar com ajuste baixo ou sem leitura | Outros avisos, só admin                                                       | `/ar-condicionado`                                 |
| Passagem                           | Rota ativa no preço-alvo ou com a queda definida na rota, em vez de 10% fixos | `/passagens`                                       |
| Servidor                           | Igual a hoje                                                                  | `/servidor?aba=sistema`                            |
| Internet                           | Igual a hoje                                                                  | `/servidor?aba=internet`                           |
| Conta ou fatura                    | Acima                                                                         | `/gestao-financeira?ano=&mes=&pessoa=` do mês dela |

A vacina vem da agenda da criança na API, que já ignora dose com prazo encerrado.

## Ação no sino

Conta ou fatura avisada sozinha ganha o botão "Marcar como paga" ao lado do texto, separado do toque que abre a tela.
Depois de marcar, o aviso sai da lista e aparece "Desfazer" por 6 segundos (o mesmo aviso rápido já usado no sistema).
Se a gravação falhar, o aviso volta e a tela mostra o erro. Aviso agrupado não tem o botão: abre a faixa em Finanças.

## Se uma fonte falhar

O sino mostra as outras, como hoje, e não diz "Tudo em dia!" se contas ou faturas não carregaram: diz "Não foi possível
conferir as contas".

## Testes

- Vitest: virada de mês e de ano, janela de 12 meses, agrupamento, cartão sem vencimento, fatura zerada, selo do
  financiamento, vacina, ar, metas da rota e links.
- API: permissão do usuário comum, cartão dividido, marcar e desmarcar, agenda lendo a marcação e a migration.
- Playwright (celular e computador): marcar no sino e desfazer, faixa e marcar todas, e marcar em Finanças aparecendo em
  Cartões.

## Ordem para pôr no ar

Migration, API e front, nessa ordem e juntos: entre a API e o front, a tela antiga mostra a fatura como não paga.

## Decisões minhas, para conferir

- Vacina atrasada é urgente e fica no número do sino até ser registrada.
- "Marcar todas" grava o vencimento como data do pagamento, não o dia de hoje.
- Fatura marcada por qualquer pessoa na regra antiga vira paga no cartão inteiro.
- O limite é de 12 meses: atraso mais antigo que isso não aparece.
