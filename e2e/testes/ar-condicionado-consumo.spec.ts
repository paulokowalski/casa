import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import {
  agoraFalso,
  aparelhoNoDia,
  arFalso,
  diaFalso,
  diaMedido,
  diasFalsos,
  pontoDoDia,
  ROTA_DO_SOL,
  solFalso,
  tarifaDeUmReal,
} from './arCondicionadoFalso';

const FALSO = 'climate.e2e_falso';
const OUTRO = 'climate.e2e_outro';
const HOJE = '2026-12-16';

const doisAres = (page: Page) => agoraFalso(page, [arFalso(), arFalso({ aparelho: OUTRO, nome: 'Outro E2E' })]);

const daTela = (page: Page) => {
  const consumo = page.getByRole('region', { name: 'Consumo' });
  return {
    consumo,
    aparelho: consumo.getByRole('group', { name: 'Aparelho' }),
    atalhos: consumo.getByRole('group', { name: 'Atalhos do período' }),
    de: consumo.getByLabel('De', { exact: true }),
    ate: consumo.getByLabel('Até', { exact: true }),
    grafico: consumo.getByRole('group', { name: 'Gráfico do consumo' }),
    detalhes: consumo.getByRole('group', { name: 'Detalhes do dia' }),
  };
};

const datasDe = (primeira: string, quantas: number) =>
  Array.from({ length: quantas }, (_, i) =>
    new Date(Date.parse(`${primeira}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
  );

const novembroEDezembro = (aparelho: string, emNovembro: number, emDezembro: number) => [
  ...datasDe('2026-11-01', 30).map((data) => diaMedido(data, aparelho, emNovembro)),
  ...datasDe('2026-12-01', 15).map((data) => diaMedido(data, aparelho, emDezembro)),
];

async function abrir(page: Page) {
  await entrar(page);
  await page.goto('/ar-condicionado');
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${HOJE}T12:00:00-03:00`));
  await tarifaDeUmReal(page);
  await solFalso(page, []);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/horas\?/, (route) => route.fulfill({ json: [] }));
});

test('a tela abre em hoje, por hora, com a soma dos ares e sem os números fixos antigos', async ({ page }) => {
  await doisAres(page);
  const datas = await diaFalso(page, (data) => [
    aparelhoNoDia(diaMedido(data, FALSO, 1), [pontoDoDia('10:00', 60000)]),
    aparelhoNoDia(diaMedido(data, OUTRO, 0.5), [pontoDoDia('09:00', 30000)]),
  ]);
  const pedidos = await diasFalsos(page, []);
  await abrir(page);
  const { consumo, atalhos, de, ate, grafico, aparelho, detalhes } = daTela(page);

  await expect(de).toHaveValue(HOJE);
  await expect(ate).toHaveValue(HOJE);
  await expect(atalhos.getByRole('button', { name: 'Hoje' })).toHaveAttribute('aria-pressed', 'true');
  await expect(consumo.getByRole('group', { name: 'Consumo · hoje: 1,5 kWh' })).toContainText('soma de 2 ares');
  await expect(consumo.getByRole('group', { name: /^Custo: R\$\s1,50$/ })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Maior hora: 10h' })).toContainText('1 kWh');
  await expect(consumo.getByText('kWh por hora · hoje')).toBeVisible();
  await expect(grafico).toBeVisible();
  await expect(detalhes).toHaveCount(0);
  expect(new Set(datas)).toEqual(new Set([HOJE]));
  expect(pedidos).toEqual([]);

  await expect(consumo.getByRole('group', { name: /^(Esta semana|Este mês)/ })).toHaveCount(0);
  await expect(consumo.getByRole('button', { name: /^(Dia|Mês|Ano)$/ })).toHaveCount(0);
  await expect(consumo.getByText(/^Sem medição por/)).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · hoje: 0,5 kWh' })).toBeVisible();
});

test('os atalhos de 3, 5 e 10 dias mudam os números e o gráfico, e a aba do ar continua escolhida', async ({
  page,
}) => {
  await doisAres(page);
  await diaFalso(page, () => []);
  const pedidos = await diasFalsos(page, [
    diaMedido('2026-12-07', FALSO, 20),
    diaMedido('2026-12-12', FALSO, 4),
    diaMedido('2026-12-14', FALSO, 10),
    diaMedido('2026-12-14', OUTRO, 2.5),
    diaMedido(HOJE, OUTRO, 1.5),
  ]);
  await abrir(page);
  const { consumo, atalhos, de, aparelho } = daTela(page);

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(de).toHaveValue('2026-12-14');
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 14 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Média por dia: 12,5 kWh' })).toContainText(/R\$\s12,50$/);
  await expect(consumo.getByRole('group', { name: /^Previsão do mês/ })).toHaveCount(0);
  await expect(consumo.getByText('kWh por dia · 14/12 a 16/12')).toBeVisible();

  await atalhos.getByRole('button', { name: '5 dias' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 12/12 a 16/12: 18 kWh' })).toBeVisible();
  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 12/12 a 16/12: 4 kWh' })).toBeVisible();

  await atalhos.getByRole('button', { name: '10 dias' }).click();
  await expect(aparelho.getByRole('button', { name: 'Outro E2E' })).toHaveAttribute('aria-pressed', 'true');
  await aparelho.getByRole('button', { name: 'Todos' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 07/12 a 16/12: 38 kWh' })).toBeVisible();
  expect(pedidos).toEqual(['2026-12-11..2026-12-16', '2026-12-07..2026-12-16', '2026-11-27..2026-12-16']);
});

test('este mês mostra a previsão, a média comparada com o mês anterior e o consumo com sol', async ({ page }) => {
  await doisAres(page);
  await diaFalso(page, () => []);
  const pedidos = await diasFalsos(page, [
    ...novembroEDezembro(FALSO, 10, 8),
    ...novembroEDezembro(OUTRO, 1, 1),
    diaMedido(HOJE, FALSO, 2),
  ]);
  const pedidosDoSol = await solFalso(page, [
    { aparelho: FALSO, kwh: 100, kwhComSol: 40 },
    { aparelho: OUTRO, kwh: 20, kwhComSol: 14 },
  ]);
  await abrir(page);
  const { consumo, atalhos, de, ate, aparelho } = daTela(page);

  await atalhos.getByRole('button', { name: 'Este mês' }).click();
  await expect(atalhos.getByRole('button', { name: 'Este mês' })).toHaveAttribute('aria-pressed', 'true');
  await expect(de).toHaveValue('2026-12-01');
  await expect(ate).toHaveValue(HOJE);
  await expect(consumo.getByRole('group', { name: 'Consumo · 01/12 a 16/12: 137 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Previsão do mês: 279 kWh' })).toContainText(/R\$\s279,00$/);
  await expect(consumo.getByRole('group', { name: 'Média por dia: 9 kWh' })).toContainText(
    /R\$\s9,00 · 18% a menos que em novembro$/,
  );
  await expect(consumo.getByRole('group', { name: 'Com sol: até 45%' })).toContainText(
    '54 kWh enquanto as placas geravam',
  );
  expect(new Set(pedidos)).toEqual(new Set(['2026-11-01..2026-12-16']));
  expect(pedidosDoSol.at(-1)).toBe('2026-12-01..2026-12-16');

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Previsão do mês: 31 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Média por dia: 1 kWh' })).toContainText(
    'Parecida com a de novembro',
  );
  await expect(consumo.getByRole('group', { name: 'Com sol: até 70%' })).toBeVisible();
});

test('com um mês na tela as setas trocam o mês e não passam do atual', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  await diasFalsos(page, novembroEDezembro(FALSO, 10, 8));
  await abrir(page);
  const { consumo, atalhos, de, ate } = daTela(page);
  const anterior = consumo.getByRole('button', { name: 'Mês anterior' });
  const proximo = consumo.getByRole('button', { name: 'Próximo mês' });

  await atalhos.getByRole('button', { name: 'Este mês' }).click();
  await expect(proximo).toBeDisabled();
  await expect(consumo.getByRole('button', { name: 'Dia anterior' })).toHaveCount(0);
  const larguraDaTela = page.viewportSize()?.width ?? 0;
  const caixa = await proximo.boundingBox();
  expect((caixa?.x ?? larguraDaTela) + (caixa?.width ?? 0)).toBeLessThanOrEqual(larguraDaTela);

  await anterior.click();
  await expect(de).toHaveValue('2026-11-01');
  await expect(ate).toHaveValue('2026-11-30');
  await expect(consumo.getByRole('group', { name: 'Consumo · 01/11 a 30/11: 300 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: /^Previsão do mês/ })).toHaveCount(0);
  await expect(atalhos.getByRole('button', { pressed: true })).toHaveCount(0);

  await proximo.click();
  await expect(ate).toHaveValue(HOJE);
  await expect(proximo).toBeDisabled();
});

test('com poucos dias medidos a previsão espera e, com 3, diz desde quando mede', async ({ page }) => {
  await doisAres(page);
  await diaFalso(page, () => []);
  await diasFalsos(page, [
    ...datasDe('2026-12-14', 2).map((data) => diaMedido(data, FALSO, 10)),
    ...datasDe('2026-12-13', 3).map((data) => diaMedido(data, OUTRO, 1)),
  ]);
  await abrir(page);
  const { consumo, atalhos, aparelho } = daTela(page);

  await atalhos.getByRole('button', { name: 'Este mês' }).click();
  await aparelho.getByRole('button', { name: 'Falso E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Previsão do mês: —' })).toContainText('a partir de 3 dias medidos');
  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Previsão do mês: 19 kWh' })).toContainText(
    /R\$\s19,00 · medição desde 13\/12$/,
  );
});

test('o consumo com sol guarda o lugar enquanto lê e a falha dele não esconde o resto', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  await diasFalsos(page, [diaMedido('2026-12-15', FALSO, 3)]);
  await abrir(page);
  const { consumo, atalhos } = daTela(page);
  let responder = () => {};
  const espera = new Promise<void>((resolve) => (responder = resolve));
  await page.unroute(ROTA_DO_SOL);
  await page.route(ROTA_DO_SOL, async (route) => {
    await espera;
    await route.fulfill({ status: 503, body: '' });
  });

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByRole('group', { name: 'Com sol: …' })).toBeVisible();
  responder();
  await expect(consumo.getByRole('group', { name: 'Com sol: —' })).toContainText('sem o histórico da geração agora');
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 3 kWh' })).toBeVisible();
  await expect(consumo.getByRole('alert').filter({ hasText: 'consumo com sol' })).toHaveCount(0);
});

test('ar sem medição de energia mostra o uso em horas, sem previsão nem sol', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  await diasFalsos(
    page,
    datasDe('2026-12-01', 15).map((data) => diaMedido(data, FALSO, null)),
  );
  await abrir(page);
  const { consumo, atalhos } = daTela(page);

  await atalhos.getByRole('button', { name: 'Este mês' }).click();
  await expect(consumo.getByRole('group', { name: 'Uso · 01/12 a 16/12: 15 h' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Média por dia: 1 h' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: /^(Previsão do mês|Com sol)/ })).toHaveCount(0);
});

test('o consumo avisa quando faltam medições, só do ar escolhido', async ({ page }) => {
  await doisAres(page);
  await diaFalso(page, () => []);
  await diasFalsos(page, [
    { ...diaMedido('2026-12-14', FALSO, 4), minutosComDados: 1320, minutosSemPotencia: 10 },
    diaMedido('2026-12-15', FALSO, 4),
    diaMedido(HOJE, FALSO, 4),
    diaMedido(HOJE, OUTRO, 1),
  ]);
  await abrir(page);
  const { consumo, atalhos, aparelho } = daTela(page);

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByText(`Sem medição por 2h 10min em ${FALSO}: o consumo real pode ser maior.`)).toBeVisible();
  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 1 kWh' })).toBeVisible();
  await expect(consumo.getByText(/^Sem medição por/)).toHaveCount(0);
});

test('o período digitado vale para o consumo e para quando cada ar fica ligado', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  await diasFalsos(page, [diaMedido('2026-12-02', FALSO, 3)]);
  const horas: string[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/horas\?/, (route) => {
    const parametros = new URL(route.request().url()).searchParams;
    horas.push(`${parametros.get('de')}..${parametros.get('ate')}`);
    return route.fulfill({ json: [] });
  });
  await abrir(page);
  const { consumo, atalhos, de, ate } = daTela(page);

  await de.fill('2026-12-01');
  await ate.fill('2026-12-04');
  await expect(consumo.getByRole('group', { name: 'Consumo · 01/12 a 04/12: 3 kWh' })).toBeVisible();
  await expect(atalhos.getByRole('button', { pressed: true })).toHaveCount(0);
  expect(horas[0]).toBe(`${HOJE}..${HOJE}`);
  expect(horas.at(-1)).toBe('2026-12-01..2026-12-04');
  await page.getByRole('button', { name: 'Quando cada ar fica ligado' }).click();
  await expect(page.getByText('Sem leituras de 01/12 a 04/12.')).toBeVisible();
});

test('período inválido avisa, não consulta a API e volta ao normal ao corrigir', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  const pedidos = await diasFalsos(page, [diaMedido('2026-12-10', FALSO, 3)]);
  await abrir(page);
  const { consumo, atalhos, de, ate, grafico } = daTela(page);

  await atalhos.getByRole('button', { name: '10 dias' }).click();
  await expect(grafico).toBeVisible();
  const antes = pedidos.length;
  await ate.fill('2026-12-01');
  await expect(consumo.getByText('A data inicial precisa ser anterior ou igual à final.')).toBeVisible();
  await expect(grafico).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Quando cada ar fica ligado' })).toHaveCount(0);
  await ate.fill('2026-12-17');
  await expect(consumo.getByText('O período não pode passar de hoje.')).toBeVisible();
  expect(pedidos).toHaveLength(antes);

  await de.fill('2026-12-09');
  await ate.fill('2026-12-11');
  await expect(consumo.getByRole('group', { name: 'Consumo · 09/12 a 11/12: 3 kWh' })).toBeVisible();
});

test('as setas trocam o dia, não passam de hoje e somem com mais de um dia', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, () => []);
  await diasFalsos(page, []);
  await abrir(page);
  const { consumo, atalhos, de, ate } = daTela(page);
  await expect(consumo.getByText('Sem leituras hoje.')).toBeVisible();
  await expect(consumo.getByRole('button', { name: 'Próximo dia' })).toBeDisabled();
  const larguraDaTela = page.viewportSize()?.width ?? 0;
  for (const controle of [de, ate, consumo.getByRole('button', { name: 'Próximo dia' })]) {
    const caixa = await controle.boundingBox();
    expect((caixa?.x ?? larguraDaTela) + (caixa?.width ?? 0)).toBeLessThanOrEqual(larguraDaTela);
  }

  await consumo.getByRole('button', { name: 'Dia anterior' }).click();
  await expect(consumo.getByText('Sem leituras em 15/12/2026.')).toBeVisible();
  await expect(de).toHaveValue('2026-12-15');
  await expect(ate).toHaveValue('2026-12-15');

  await consumo.getByRole('button', { name: 'Próximo dia' }).click();
  await expect(consumo.getByText('Sem leituras hoje.')).toBeVisible();

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByText('Sem leituras de 14/12 a 16/12.')).toBeVisible();
  await expect(consumo.getByRole('button', { name: 'Dia anterior' })).toHaveCount(0);
});

test('a aba de um ar em um dia só mostra os detalhes do dia, que somem com mais dias', async ({ page }) => {
  await doisAres(page);
  await diaFalso(page, (data) => [
    aparelhoNoDia(
      diaMedido(data, FALSO, 1.5, 3),
      [pontoDoDia('10:00', 800), pontoDoDia('10:01', null), pontoDoDia('10:02', 1250)],
      [{ inicio: `${data}T10:01:00`, fim: `${data}T10:03:00`, minutos: 2 }],
    ),
    aparelhoNoDia(diaMedido(data, OUTRO, null, 1), [pontoDoDia('10:00', null)]),
  ]);
  await diasFalsos(page, [diaMedido('2026-12-15', FALSO, 1)]);
  await abrir(page);
  const { consumo, aparelho, atalhos, detalhes } = daTela(page);

  await aparelho.getByRole('button', { name: 'Falso E2E' }).click();
  await expect(detalhes.getByRole('group', { name: 'Pico de potência: 1.250 W' })).toBeVisible();
  await expect(detalhes.getByRole('group', { name: 'Potência média ligado: 1.025 W' })).toBeVisible();
  await expect(detalhes.getByRole('group', { name: 'Ligado: 3min' })).toContainText('no máximo 2min');
  await expect(consumo.getByRole('img', { name: 'Potência' })).toBeVisible();
  await expect(detalhes.getByRole('img', { name: 'Temperatura ajustada × ambiente' })).toBeVisible();
  await expect(consumo.getByText(/faixas vermelhas = compressor no máximo/)).toHaveCount(2);
  await expect(consumo.getByRole('list', { name: 'Consumo por aparelho' })).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: /^Uso · hoje: / })).toBeVisible();
  await expect(consumo.getByRole('group', { name: /^Custo/ })).toHaveCount(0);
  await expect(detalhes.getByRole('group', { name: 'Pico de potência: —' })).toBeVisible();
  await expect(consumo.getByRole('img', { name: 'Potência' })).toHaveCount(0);
  await expect(consumo.getByText(/faixas vermelhas/)).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Falso E2E' }).click();
  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 1 kWh' })).toBeVisible();
  await expect(detalhes).toHaveCount(0);
});

test('a resposta atrasada de outro período não toma o lugar do escolhido', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await diaFalso(page, (data) => [aparelhoNoDia(diaMedido(data, FALSO, 1.5), [pontoDoDia('10:00', 900)])]);
  let atrasou = false;
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    atrasou = true;
    await route.fulfill({ json: [diaMedido(HOJE, FALSO, 99)] });
  });
  await abrir(page);
  const { consumo, atalhos } = daTela(page);
  const deHoje = consumo.getByRole('group', { name: 'Consumo · hoje: 1,5 kWh' });
  await expect(deHoje).toBeVisible();

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await atalhos.getByRole('button', { name: 'Hoje' }).click();
  await expect.poll(() => atrasou, { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(300);
  await expect(deHoje).toBeVisible();
  await expect(consumo.getByText(/99/)).toHaveCount(0);
});

test('a falha de um período mostra o aviso e some ao trocar para outro que responde', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => route.fulfill({ status: 500, body: '' }));
  await diasFalsos(page, [diaMedido(HOJE, FALSO, 2)]);
  await abrir(page);
  const { consumo, atalhos } = daTela(page);
  const aviso = consumo.getByText('Não foi possível carregar o dia do ar.');
  await expect(aviso).toBeVisible();
  await page.unroute(/\/casa-api\/v1\/ar-condicionado\/dia\?/);
  await diaFalso(page, () => []);

  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 2 kWh' })).toBeVisible();
  await expect(aviso).toHaveCount(0);

  await page.unroute(/\/casa-api\/v1\/ar-condicionado\/dias\?/);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => route.fulfill({ status: 500, body: '' }));
  await atalhos.getByRole('button', { name: '5 dias' }).click();
  await expect(consumo.getByText('Não foi possível carregar o uso por dia.')).toBeVisible();
});

test('cada barra mostra o somatório dos ares e o quadro da barra traz o Total', async ({ page }) => {
  await doisAres(page);
  await diaFalso(page, () => []);
  await diasFalsos(page, [diaMedido('2026-12-14', FALSO, 4), diaMedido(HOJE, FALSO, 10), diaMedido(HOJE, OUTRO, 2.5)]);
  await abrir(page);
  const { atalhos, aparelho, grafico } = daTela(page);
  await atalhos.getByRole('button', { name: '3 dias' }).click();
  const totais = grafico.locator('.recharts-label-list text');
  await expect(totais.filter({ hasText: /^12,5$/ })).toBeVisible();
  await expect(totais.filter({ hasText: /^4$/ })).toBeVisible();

  await grafico.scrollIntoViewIfNeeded();
  const area = await grafico.locator('.recharts-cartesian-grid').boundingBox();
  if (!area) throw new Error('gráfico sem área');
  await page.mouse.move(area.x + area.width - 6, area.y + area.height * 0.5);
  await expect(grafico.getByText(/^Total/)).toBeVisible();
  await expect(grafico.getByText(/12,5 kWh · R\$\s12,50/)).toBeVisible();

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(totais.filter({ hasText: /^2,5$/ })).toBeVisible();
  await expect(totais.filter({ hasText: /^12,5$/ })).toHaveCount(0);
  await expect(grafico.getByText(/^Total/)).toHaveCount(0);
});

test(
  'os somatórios não se sobrepõem e somem quando as barras não cabem',
  { tag: '@computador' },
  async ({ page }, info) => {
    const celular = info.project.name === 'celular';
    await agoraFalso(page, [arFalso()]);
    await diaFalso(page, (data) => [
      aparelhoNoDia(
        diaMedido(data, FALSO, 28.8),
        Array.from({ length: 24 }, (_, h) => pontoDoDia(`${String(h).padStart(2, '0')}:00`, 72000)),
      ),
    ]);
    const datas = Array.from({ length: 40 }, (_, i) =>
      new Date(Date.UTC(2026, 10, 7 + i, 12)).toISOString().slice(0, 10),
    );
    await diasFalsos(
      page,
      datas.map((data) => diaMedido(data, FALSO, 28.8)),
    );
    await abrir(page);
    const { atalhos, de, grafico } = daTela(page);
    const totais = grafico.locator('.recharts-label-list text');
    const cabem = async () => {
      const caixas = await totais.evaluateAll((textos) =>
        textos.map((t) => t.getBoundingClientRect()).map(({ left, right }) => ({ left, right })),
      );
      const emOrdem = [...caixas].sort((a, b) => a.left - b.left);
      return emOrdem.every((caixa, i) => i === 0 || caixa.left >= emOrdem[i - 1].right);
    };

    await expect(totais).toHaveText(Array.from({ length: 24 }, () => '1,2'));
    await expect(totais.first()).toBeVisible({ visible: !celular });
    if (!celular) expect(await cabem()).toBe(true);

    await atalhos.getByRole('button', { name: '10 dias' }).click();
    await expect(totais).toHaveText(Array.from({ length: 10 }, () => '28,8'));
    await expect(totais.first()).toBeVisible();
    expect(await cabem()).toBe(true);

    await de.fill(datas[0]);
    await expect(totais).toHaveCount(40);
    await expect(totais.first()).toBeHidden();
  },
);

test('a potência aparece em Todos com uma linha por ar, por minuto em um dia e por hora em vários', async ({
  page,
}) => {
  await doisAres(page);
  const datas = await diaFalso(page, (data) => [
    aparelhoNoDia(diaMedido(data, FALSO, 1), [pontoDoDia('10:00', 800), pontoDoDia('10:01', 900)]),
    aparelhoNoDia(diaMedido(data, OUTRO, 1), [pontoDoDia('10:00', 500), pontoDoDia('10:01', 700)]),
  ]);
  await diasFalsos(page, [diaMedido(HOJE, FALSO, 1), diaMedido(HOJE, OUTRO, 1)]);
  await abrir(page);
  const { consumo, atalhos, aparelho, de } = daTela(page);
  const potencia = consumo.getByRole('img', { name: 'Potência' });
  const linhas = potencia.locator('.recharts-area-curve');

  await expect(consumo.getByText('Watts a cada minuto')).toBeVisible();
  await expect(linhas).toHaveCount(2);
  await expect(potencia.getByText('Outro E2E')).toBeVisible();

  datas.length = 0;
  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByText('Watts, média de cada hora')).toBeVisible();
  await expect(linhas).toHaveCount(2);
  expect([...datas].sort()).toEqual(['2026-12-14', '2026-12-15', HOJE]);

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(linhas).toHaveCount(1);

  datas.length = 0;
  await de.fill('2026-12-06');
  await expect(consumo.getByText('Escolha até 10 dias para ver o gráfico de potência.')).toBeVisible();
  await expect(potencia).toHaveCount(0);
  expect(datas).toEqual([]);
});

test('a falha na potência de vários dias avisa sem esconder o consumo', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => route.fulfill({ status: 500, body: '' }));
  await diasFalsos(page, [diaMedido(HOJE, FALSO, 2)]);
  await abrir(page);
  const { consumo, atalhos } = daTela(page);
  await atalhos.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByText('Potência: Não foi possível carregar o dia do ar.')).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Consumo · 14/12 a 16/12: 2 kWh' })).toBeVisible();
});
