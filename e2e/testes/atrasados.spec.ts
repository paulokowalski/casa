import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarConta, criarFinanciamento, criarPessoa, mesDistante, segurar, type PessoaDeTeste } from './contasDeTeste';

const enderecoDe = ({ ano, mes }: { ano: number; mes: number }, pessoa: PessoaDeTeste) =>
  `/gestao-financeira?ano=${ano}&mes=${mes}&pessoa=${pessoa.id}`;

const faixaDe = (page: Page) => page.getByRole('region', { name: 'Contas atrasadas' });

async function pessoaComTresAtrasadas(page: Page): Promise<PessoaDeTeste> {
  const pessoa = await criarPessoa(page);
  await criarConta(page, pessoa.id, { descricao: 'Luz E2E', valor: 100, meses: -2, dia: 10 });
  await criarConta(page, pessoa.id, { descricao: 'Gás E2E', valor: 200, meses: -1, dia: 5 });
  await criarConta(page, pessoa.id, { descricao: 'Água E2E', valor: 300, meses: -1, dia: 15 });
  return pessoa;
}

test('a faixa mostra os atrasados em qualquer mês aberto e leva para o mês de cada um', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);

  await page.goto(enderecoDe({ ano: 2024, mes: 3 }, pessoa));
  await expect(faixaDe(page)).toContainText(/3 atrasadas: R\$\s600/);
  await page.goto(enderecoDe(mesDistante(1), pessoa));
  await expect(faixaDe(page)).toContainText(/3 atrasadas: R\$\s600/);
  await expect(faixaDe(page).getByText('Luz E2E')).toHaveCount(0);

  await faixaDe(page).getByRole('button', { name: 'Ver', exact: true }).click();
  await expect(faixaDe(page).getByText('Luz E2E')).toBeVisible();
  await page.screenshot({ path: `e2e/.saida/atrasados-${test.info().project.name}.png`, fullPage: true });
  await faixaDe(page)
    .getByRole('button', { name: /^Ver mês/ })
    .first()
    .click();

  const { ano, mes } = mesDistante(-2);
  await expect(page).toHaveURL(new RegExp(`ano=${ano}&mes=${mes}&pessoa=${pessoa.id}`));
  await expect(page.getByRole('checkbox', { name: 'Marcar Luz E2E como paga' })).toBeVisible();
});

const LISTA_DE_PESSOAS = /\/v1\/pessoas$/;

function segurarAtrasadosDe(page: Page, pessoa: PessoaDeTeste) {
  const { ano, mes } = mesDistante(1);
  const mesSeguinte = `${ano}-${String(mes).padStart(2, '0')}`;
  return segurar(
    page,
    /\/v1\/contas\/lancamentos\?/,
    (pedido) => pedido.get('ate') === mesSeguinte && pedido.get('pessoaId') === String(pessoa.id),
  );
}

const abaAnalise = (page: Page) => page.getByRole('tab', { name: 'Análise' });
const contaAPagar = (page: Page) => page.getByRole('checkbox', { name: 'Marcar Água E2E como paga' });

test('as abas e as contas só aceitam toque depois de saber se há atrasados acima delas', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  const liberar = await segurarAtrasadosDe(page, pessoa);
  await page.goto(enderecoDe(mesDistante(-1), pessoa));

  await expect(page.getByRole('region', { name: 'Indicadores do mês' })).toContainText(/R\$\s500,00/);
  await expect(abaAnalise(page)).toBeHidden();
  await expect(contaAPagar(page)).toBeHidden();
  liberar();

  await expect(contaAPagar(page)).toBeVisible();
  expect(await faixaDe(page).isVisible()).toBe(true);
  await abaAnalise(page).click();
  await expect(page).toHaveURL(/aba=analise/);
});

test('ao trocar para quem não tem atrasados, as abas esperam a leitura e voltam', async ({ page }) => {
  await entrar(page);
  const comAtraso = await pessoaComTresAtrasadas(page);
  const emDia = await criarPessoa(page);
  const liberar = await segurarAtrasadosDe(page, emDia);
  await page.goto(enderecoDe(mesDistante(-1), comAtraso));
  await expect(abaAnalise(page)).toBeVisible();

  await page.getByRole('combobox', { name: 'Pessoa' }).click();
  await page.getByRole('option', { name: emDia.nome }).click();
  await expect(faixaDe(page)).toHaveCount(0);
  await expect(abaAnalise(page)).toBeHidden();
  liberar();

  await expect(abaAnalise(page)).toBeVisible();
  expect(await faixaDe(page).count()).toBe(0);
});

test('enquanto a lista de pessoas não chega, as abas esperam', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  const liberar = await segurar(page, LISTA_DE_PESSOAS);
  await page.goto(enderecoDe(mesDistante(-1), pessoa));

  await expect(page.getByRole('heading', { name: 'Gestão Financeira' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Análise', includeHidden: true })).toHaveCount(1);
  await expect(abaAnalise(page)).toBeHidden();
  liberar();

  await expect(abaAnalise(page)).toBeVisible();
  expect(await faixaDe(page).isVisible()).toBe(true);
});

test('se a lista de pessoas falhar, a tela diz e as abas não ficam escondidas', async ({ page }) => {
  await entrar(page);
  await page.route(LISTA_DE_PESSOAS, (r) => r.fulfill({ status: 503, json: { mensagem: 'Pessoas fora do ar' } }));
  await page.goto('/gestao-financeira');

  await expect(page.getByRole('alert').filter({ hasText: 'Pessoas fora do ar' })).toBeVisible();
  await expect(abaAnalise(page)).toBeVisible();
});

test('sem ninguém cadastrado, a tela pede uma pessoa e as abas não ficam escondidas', async ({ page }) => {
  await entrar(page);
  await page.route(LISTA_DE_PESSOAS, (r) => r.fulfill({ json: [] }));
  await page.goto('/gestao-financeira');

  await expect(page.getByText('Cadastre uma pessoa para começar.')).toBeVisible();
  await expect(abaAnalise(page)).toBeVisible();
});

test('trocar a pessoa troca a faixa, e sem atraso ela não aparece', async ({ page }) => {
  await entrar(page);
  const comAtraso = await pessoaComTresAtrasadas(page);
  const emDia = await criarPessoa(page);
  await page.goto(enderecoDe(mesDistante(1), comAtraso));
  await expect(faixaDe(page)).toBeVisible();

  await page.getByRole('combobox', { name: 'Pessoa' }).click();
  await page.getByRole('option', { name: emDia.nome }).click();

  await expect(page).toHaveURL(new RegExp(`pessoa=${emDia.id}`));
  await expect(faixaDe(page)).toHaveCount(0);
});

test('marcar uma tira só ela da faixa', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  await page.goto(enderecoDe(mesDistante(-1), pessoa));
  await faixaDe(page).getByRole('button', { name: 'Ver', exact: true }).click();

  await faixaDe(page)
    .getByRole('button', { name: /^Marcar Gás E2E de/ })
    .click();

  await expect(faixaDe(page)).toContainText(/2 atrasadas: R\$\s400/);
  await expect(page.getByRole('checkbox', { name: 'Desmarcar Gás E2E como paga' })).toBeVisible();
});

test('marcar todas pede confirmação, usa o vencimento como data e esvazia a faixa', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  await page.goto(enderecoDe(mesDistante(-1), pessoa));
  await faixaDe(page).getByRole('button', { name: 'Ver', exact: true }).click();
  await faixaDe(page).getByRole('button', { name: 'Marcar todas como pagas' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar todas como pagas' });
  await expect(dialogo).toContainText(/Marcar 3 contas e faturas \(R\$\s600\) como pagas\?/);

  const datas: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'PATCH') datas.push((r.postDataJSON() as { dataPagamento: string }).dataPagamento.slice(8));
  });
  await dialogo.getByRole('button', { name: 'Marcar todas' }).click();

  await expect(page.getByText('3 marcadas como pagas.')).toBeVisible();
  await expect(faixaDe(page)).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Desmarcar Água E2E como paga' })).toBeVisible();
  expect(datas).toEqual(['10', '05', '15']);
});

test('se uma falhar ao marcar todas, as outras ficam e a tela diz quantas faltaram', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  await page.goto(enderecoDe(mesDistante(1), pessoa));
  await faixaDe(page).getByRole('button', { name: 'Ver', exact: true }).click();
  let pedidos = 0;
  await page.route(/\/v1\/contas\/lancamentos\/[^?]+$/, (r) => {
    pedidos++;
    return pedidos === 1 ? r.fulfill({ status: 500, json: {} }) : r.fallback();
  });
  await faixaDe(page).getByRole('button', { name: 'Marcar todas como pagas' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Marcar todas' }).click();

  await expect(page.getByText('2 marcadas. 1 não foi salva: tente de novo.')).toBeVisible();
  await expect(faixaDe(page)).toContainText(/1 atrasada: R\$\s100/);
});

test('se a leitura dos atrasados falhar, a tela diz e deixa tentar de novo', async ({ page }) => {
  await entrar(page);
  const pessoa = await pessoaComTresAtrasadas(page);
  let foraDoAr = true;
  await page.route(/\/v1\/faturas\?/, (r) => {
    const periodo = new URL(r.request().url()).searchParams;
    const leituraDosAtrasados = periodo.get('de') !== periodo.get('ate');
    return foraDoAr && leituraDosAtrasados ? r.fulfill({ status: 503, json: {} }) : r.fallback();
  });
  await page.goto(enderecoDe(mesDistante(1), pessoa));
  const erro = page.getByRole('alert').filter({ hasText: 'Não foi possível conferir os atrasados.' });
  await expect(erro).toBeVisible();
  await expect(abaAnalise(page)).toBeVisible();

  foraDoAr = false;
  await erro.getByRole('button', { name: 'Tentar de novo' }).click();

  await expect(erro).toHaveCount(0);
  await expect(faixaDe(page)).toContainText('3 atrasadas');
});

test('financiamento com parcela vencida sem pagar deixa de dizer "Em dia"', async ({ page }) => {
  test.skip(new Date().getDate() === 1, 'a parcela deste mês vence no dia 1 e ainda não está atrasada');
  await entrar(page);
  const pessoa = await criarPessoa(page);
  await criarFinanciamento(page, pessoa.id, 'Carro E2E');
  await page.goto(enderecoDe(mesDistante(1), pessoa));

  const cartao = page.getByRole('button', { name: 'Ver todas as parcelas de Carro E2E' });
  await expect(cartao).toContainText('3 parcelas atrasadas');
  await expect(cartao).not.toContainText('Em dia');
});
