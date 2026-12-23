import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar } from './apoio';

interface ContaFalsa {
  valor: number;
  dia: number;
  paga?: boolean;
}

interface MesFalso {
  ano: number;
  mes: number;
  contas?: ContaFalsa[];
  cartao?: number[];
  cartaoPorMes?: Record<number, Record<number, number>>;
  renda?: number | null;
  doCadastro?: boolean;
}

const dois = (n: number) => String(n).padStart(2, '0');

const lancamentoFalso = ({ ano, mes }: MesFalso, { valor, dia, paga = false }: ContaFalsa, i: number) => ({
  id: `l${i}`,
  contaId: `c${i}`,
  descricao: `Conta E2E ${i}`,
  categoria: null,
  tipo: 'UNICA',
  competencia: `${ano}-${dois(mes)}`,
  vencimento: `${ano}-${dois(mes)}-${dois(dia)}`,
  numeroParcela: null,
  totalParcelas: null,
  valor,
  valorEstimado: false,
  paga,
  dataPagamento: null,
  debitoAutomatico: false,
  valorVariavel: false,
});

const parcelaFalsa = ({ ano, mes }: MesFalso, valor: number, i: number) => ({
  id: `p${i}`,
  dataParcela: `${ano}-${dois(mes)}-10`,
  dataCompra: `${ano}-${dois(mes)}-01`,
  nomeCompra: `COMPRA E2E ${i}`,
  nomeCartao: 'E2E CARTAO',
  nomePessoa: 'ADMIN E2E',
  numeroParcela: 1,
  numeroTotalParcela: 1,
  ultimaParcela: 'SIM',
  valorFaltante: 0,
  valorParcela: valor,
  valorTotal: valor,
});

async function simularMes(page: Page, falso: MesFalso) {
  const { ano, mes, contas = [], cartao = [], cartaoPorMes = {}, renda = null, doCadastro = false } = falso;
  const competencia = `${ano}-${dois(mes)}`;
  await page.route(/\/v1\/contas(\?|$)/, (r) => r.fulfill({ json: [] }));
  await page.route(/\/v1\/contas\/lancamentos\?/, (r) =>
    r.fulfill({ json: contas.map((c, i) => lancamentoFalso(falso, c, i)) }),
  );
  await page.route(/\/v1\/rendas\//, (r) =>
    r.fulfill({ json: { competencia, valor: renda, origem: null, herdada: false, doCadastro } }),
  );
  await page.route(/\/v1\/faturas\?/, (r) => {
    const total = cartao.reduce((soma, valor) => soma + valor, 0);
    const fatura = {
      cartaoId: 'k1',
      cartao: 'E2E CARTAO',
      competencia,
      vencimento: null,
      total,
      paga: false,
      dataPagamento: null,
    };
    return r.fulfill({ json: total > 0 ? [fatura] : [] });
  });
  await page.route(/\/v1\/compras\/parcelas\/\d{4}\/\d{2}\?/, (r) => {
    const doMes = r
      .request()
      .url()
      .includes(`/parcelas/${ano}/${dois(mes)}?`);
    return r.fulfill({ json: { compras: doMes ? cartao.map((v, i) => parcelaFalsa(falso, v, i)) : [] } });
  });
  await page.route(/\/v1\/despesas\/\d{4}\?/, (r) => {
    const doAno = cartaoPorMes[Number(/despesas\/(\d{4})/.exec(r.request().url())?.[1])] ?? {};
    const despesasPorMes = Object.fromEntries(Object.entries(doAno).map(([m, valorMes]) => [m, { valorMes }]));
    return r.fulfill({ json: { despesasPorMes } });
  });
}

const MARCO = { ano: 2031, mes: 3 };
const TRES_MESES_DE_CARTAO = { 2030: { 12: 100 }, 2031: { 1: 100, 2: 100 } };

async function abrirIndicadores(page: Page, falso: Omit<MesFalso, 'ano' | 'mes'>): Promise<Locator> {
  await entrar(page);
  await simularMes(page, { ...MARCO, ...falso });
  await page.goto('/gestao-financeira?ano=2031&mes=3');
  return page.getByRole('region', { name: 'Indicadores do mês' });
}

const numero = (painel: Locator, rotulo: string) =>
  painel.getByRole('heading', { name: rotulo, exact: true }).locator('xpath=../..');

const corDoValor = (painel: Locator, rotulo: string) =>
  numero(painel, rotulo)
    .locator('p')
    .first()
    .evaluate((el) => getComputedStyle(el).color);

const mesSeguinte = () => {
  const hoje = new Date();
  const seguinte = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
  return { ano: seguinte.getFullYear(), mes: seguinte.getMonth() + 1 };
};

test('gestão financeira mostra o total e os quatro números do mês, com a próxima conta e a parte da renda', async ({
  page,
}) => {
  const painel = await abrirIndicadores(page, {
    contas: [
      { valor: 300, dia: 20 },
      { valor: 100, dia: 5, paga: true },
    ],
    cartao: [70, 30],
    renda: 1000,
  });

  await expect(painel).toContainText('Total do mêsR$ 500,00');
  await expect(numero(painel, 'Contas fixas')).toContainText('R$ 400,00');
  await expect(numero(painel, 'Contas fixas')).toContainText(/2 contas · 80(,0)?% do total/);
  await expect(numero(painel, 'Cartão de crédito')).toContainText('R$ 100,00');
  await expect(numero(painel, 'Cartão de crédito')).toContainText('2 lançamentos');
  await expect(numero(painel, 'Sobra do mês')).toContainText('R$ 500,00');
  await expect(numero(painel, 'Sobra do mês')).toContainText(/50(,0)?% da renda/);
  await expect(numero(painel, 'Contas a pagar')).toContainText('R$ 400,00');
  await expect(numero(painel, 'Contas a pagar')).toContainText('2 contas · próxima 20/03');
  expect(await corDoValor(painel, 'Sobra do mês')).toBe(await corDoValor(painel, 'Contas fixas'));
});

test('sobra negativa aparece em vermelho', async ({ page }) => {
  const painel = await abrirIndicadores(page, { contas: [{ valor: 1500, dia: 20 }], renda: 1000 });

  await expect(numero(painel, 'Sobra do mês')).toContainText('-R$ 500,00');
  expect(await corDoValor(painel, 'Sobra do mês')).not.toBe(await corDoValor(painel, 'Contas fixas'));
});

test('sem renda pede para informar, e sem conta em aberto diz que está tudo pago', async ({ page }) => {
  const painel = await abrirIndicadores(page, { contas: [{ valor: 100, dia: 5, paga: true }] });

  await expect(numero(painel, 'Sobra do mês')).toContainText('Informe a renda');
  await expect(numero(painel, 'Contas a pagar')).toContainText('R$ 0,00');
  await expect(numero(painel, 'Contas a pagar')).toContainText('Tudo pago');
});

test('com três meses de cartão, compara a fatura com a média e o total com o mês anterior', async ({ page }) => {
  const painel = await abrirIndicadores(page, {
    cartao: [150],
    cartaoPorMes: TRES_MESES_DE_CARTAO,
  });

  await expect(numero(painel, 'Cartão de crédito')).toContainText(/50(,0)?%.*vs média de 6 meses/);
  await expect(painel).toContainText(/50(,0)?%.*vs mês anterior/);
});

test('enquanto as contas não chegam, o painel não mostra valores', async ({ page }) => {
  await entrar(page);
  await simularMes(page, { ...MARCO, contas: [{ valor: 100, dia: 20 }] });
  let liberar = () => {};
  const liberado = new Promise<void>((resolver) => {
    liberar = resolver;
  });
  await page.route(/\/v1\/contas\/lancamentos\?/, async (r) => {
    await liberado;
    await r.fallback();
  });
  await page.goto('/gestao-financeira?ano=2031&mes=3');
  const painel = page.getByRole('region', { name: 'Indicadores do mês' });

  await expect(painel.getByRole('heading', { name: 'Contas fixas' })).toBeVisible();
  await expect(painel).not.toContainText('R$');
  liberar();
  await expect(numero(painel, 'Contas fixas')).toContainText('R$ 100,00');
});

for (const { caso, renda, cartaoPorMes, doCadastro } of [
  { caso: 'com renda', renda: 1000, cartaoPorMes: {} },
  { caso: 'sem renda', renda: null, cartaoPorMes: {} },
  { caso: 'com média do cartão', renda: 1000, cartaoPorMes: TRES_MESES_DE_CARTAO },
  { caso: 'com renda do cadastro', renda: 1000, cartaoPorMes: {}, doCadastro: true },
]) {
  test(`${caso}, a tela não pula quando os números chegam`, async ({ page }) => {
    await entrar(page);
    await simularMes(page, {
      ...MARCO,
      contas: [{ valor: 100, dia: 20 }],
      cartao: [70],
      cartaoPorMes,
      renda,
      doCadastro,
    });
    let liberar = () => {};
    const liberado = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    await page.route(/\/v1\/contas\/lancamentos\?/, async (r) => {
      await liberado;
      await r.fallback();
    });
    await page.goto('/gestao-financeira?ano=2031&mes=3');
    const painel = page.getByRole('region', { name: 'Indicadores do mês' });
    const fimDoPainel = () => painel.evaluate((el: HTMLElement) => el.offsetTop + el.offsetHeight);

    await expect(painel.getByRole('heading', { name: 'Contas fixas' })).toBeVisible();
    const carregando = await fimDoPainel();
    liberar();
    await expect(numero(painel, 'Contas fixas')).toContainText('R$ 100,00');
    expect(await fimDoPainel()).toBe(carregando);
  });
}

test('a previsão mostra o total e a sobra também no mês sem parcela de cartão', async ({ page }) => {
  await entrar(page);
  await simularMes(page, { ...MARCO, renda: 1000 });
  await page.route(/\/v1\/contas\/lancamentos\?.*de=2031-04/, (r) =>
    r.fulfill({ json: [lancamentoFalso({ ano: 2031, mes: 4 }, { valor: 370, dia: 5 }, 1)] }),
  );
  await page.goto('/gestao-financeira?ano=2031&mes=3&aba=analise');
  const previsao = page.getByRole('region', { name: 'Custo e sobra previstos' });

  await expect(previsao.getByText('370', { exact: true })).toBeVisible();
  await expect(previsao.getByText('+630', { exact: true })).toBeVisible();
});

test('o Início mostra o painel do mês que vem com o cartão da fatura', async ({ page }) => {
  await entrar(page);
  await simularMes(page, { ...mesSeguinte(), contas: [{ valor: 200, dia: 20 }], cartao: [50], renda: 1000 });
  await page.goto('/');
  const painel = page.getByRole('region', { name: 'Números do mês que vem' });

  await expect(painel).toContainText('Total do mêsR$ 250,00');
  await expect(numero(painel, 'Contas fixas')).toContainText('R$ 200,001 conta');
  await expect(numero(painel, 'Fatura do cartão')).toContainText('1 parcela · E2E CARTAO');
  await expect(numero(painel, 'Sobra')).toContainText('75% da renda');
  await expect(numero(painel, 'A pagar')).toContainText('2 contas em aberto');
});

test('o Início sem contas, cartão nem renda diz isso em cada número', async ({ page }) => {
  await entrar(page);
  await simularMes(page, mesSeguinte());
  await page.goto('/');
  const painel = page.getByRole('region', { name: 'Números do mês que vem' });

  await expect(numero(painel, 'Fatura do cartão')).toContainText('sem compras no cartão');
  await expect(numero(painel, 'Sobra')).toContainText('cadastre a renda em Finanças');
  await expect(numero(painel, 'A pagar')).toContainText('tudo pago');
});

test('o Início avisa quando as finanças não carregam', async ({ page }) => {
  await entrar(page);
  await simularMes(page, mesSeguinte());
  await page.route(/\/v1\/contas\/lancamentos\?/, (r) => r.fulfill({ status: 500, json: {} }));
  await page.goto('/');

  await expect(page.getByText('Não foi possível carregar suas finanças.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Números do mês que vem' })).toHaveCount(0);
});

test('o Início não mostra finanças para quem não é uma pessoa das finanças', async ({ page }) => {
  await entrar(page);
  await page.route(/\/v1\/pessoas(\?|$)/, (r) => r.fulfill({ json: [] }));
  const pessoasLidas = page.waitForResponse(/\/v1\/pessoas(\?|$)/);
  await page.goto('/');
  await pessoasLidas;

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/^Minhas finanças/)).toHaveCount(0);
});
