import { expect, test, type Page } from '@playwright/test';
import { entrarNoInicio, sairEVoltar } from './apoio';

/** Robô de passagens parado (urgente) e com uma oferta recente: dois alertas para o sino. Dados inventados. */
function passagensComAlertas() {
  const agora = new Date().toISOString();
  return {
    geradoEm: '2026-01-01T08:00:00Z',
    intervaloHoras: 6,
    moeda: 'BRL',
    desatualizado: true,
    semPrecoDesde: null,
    buscasPorRodada: 30,
    minimoDaMedia: 10,
    dias: 30,
    agrupamento: 'dia',
    rotas: [
      {
        id: 987,
        nome: 'SINO TESTE',
        ativa: true,
        vencida: false,
        primeiraIda: '2099-03-10',
        trintaDias: null,
        validadeMinutos: 1440,
        origem: ['AAA'],
        destino: ['BBB'],
        datas: [{ ida: '2099-03-10', volta: null }],
        janela: null,
        somenteIda: true,
        precoAlvo: null,
        maxEscalas: 1,
        quedaPct: 25,
        adultos: 1,
        criancas: 0,
        bebesAssento: 0,
        bebesColo: 0,
      },
    ],
    historico: [],
    alertas: [
      {
        rota: 'SINO TESTE',
        origem: 'AAA',
        destino: 'BBB',
        ida: '2099-03-10',
        volta: null,
        preco: 321,
        em: agora,
        precoAgora: 321,
      },
    ],
  };
}

test('sino do topo mostra os urgentes, depois os outros avisos, e leva para a tela de cada um', async ({ page }) => {
  await page.route(/\/v1\/passagens\?/, (route) => route.fulfill({ json: passagensComAlertas() }));
  await entrarNoInicio(page);

  const sino = page.getByRole('button', { name: /^Alertas: \d+ novos?$/ });
  await expect(sino).toBeVisible();
  await page.screenshot({ path: `e2e/.saida/sino-${test.info().project.name}.png` });

  await sino.click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await expect(painel.getByText('Robô de passagens parado')).toBeVisible();
  const outros = painel.getByRole('list', { name: 'Outros avisos' });
  await expect(outros.getByRole('button', { name: /Passagem AAA → BBB/ })).toBeVisible();
  await expect(outros.getByRole('button', { name: /Robô de passagens parado/ })).toHaveCount(0);
  await page.screenshot({ path: `e2e/.saida/sino-aberto-${test.info().project.name}.png` });

  await painel.getByRole('button', { name: /Robô de passagens parado/ }).click();
  await expect(page).toHaveURL(/\/passagens/);
  await expect(painel).toBeHidden();
});

/** Toda leitura da API falha, menos a sessão e as pessoas: nenhuma fonte de alerta responde. */
async function semFontes(page: Page) {
  await page.route(/\/v1\//, (route) => {
    const url = route.request().url();
    if (route.request().method() !== 'GET' || /\/v1\/(auth|pessoas)/.test(url)) return route.fallback();
    return route.fulfill({ status: 503, json: {} });
  });
}

async function financasVazias(page: Page) {
  const vazias: [RegExp, object][] = [
    [/\/v1\/contas(\/lancamentos)?(\?|$)/, []],
    [/\/v1\/faturas\?/, []],
    [/\/v1\/compras\/parcelas/, { compras: [] }],
    [/\/v1\/despesas\//, { despesasPorMes: {} }],
  ];
  for (const [url, json] of vazias) await page.route(url, (route) => route.fulfill({ json }));
}

test('se as finanças não carregam, o sino avisa em vez de dizer que está tudo em dia', async ({ page }) => {
  await entrarNoInicio(page);
  await semFontes(page);
  await page.reload();

  await page.getByRole('button', { name: 'Alertas: 1 novo' }).click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await expect(painel.getByText('Nenhum alerta agora. Tudo em dia!')).toHaveCount(0);
  await painel.getByRole('button', { name: /Não foi possível conferir as contas/ }).click();
  await expect(page).toHaveURL(/\/gestao-financeira/);
});

test('sem alertas importantes o sino fica sem número e o painel diz que está tudo em dia', async ({ page }) => {
  await entrarNoInicio(page);
  await semFontes(page);
  await financasVazias(page);
  await page.reload();

  const sino = page.getByRole('button', { name: 'Alertas: nenhum' });
  await expect(sino).toBeVisible();
  await expect(sino.locator('.MuiBadge-badge')).toHaveClass(/MuiBadge-invisible/);
  await sino.click();
  await expect(
    page.getByRole('dialog', { name: 'Alertas' }).getByText('Nenhum alerta agora. Tudo em dia!'),
  ).toBeVisible();
});

test('o sino abre mesmo quando os alertas chegam no meio do toque @computador', async ({ page }) => {
  await entrarNoInicio(page);
  await semFontes(page);
  await financasVazias(page);
  let responder = () => {};
  const liberado = new Promise<void>((resolve) => {
    responder = resolve;
  });
  await page.route(/\/v1\/passagens\?/, async (route) => {
    await liberado;
    await route.fulfill({ json: passagensComAlertas() });
  });
  await page.reload();

  await page.getByRole('button', { name: 'Alertas: carregando' }).hover();
  await page.mouse.down();
  responder();
  await expect(page.getByRole('button', { name: 'Alertas: 1 novo' })).toBeVisible();
  await page.mouse.up();
  await expect(page.getByRole('dialog', { name: 'Alertas' }).getByText('Robô de passagens parado')).toBeVisible();
});

test('só com avisos não urgentes o sino fica sem número, mas lista cada um', async ({ page }) => {
  await entrarNoInicio(page);
  await semFontes(page);
  await financasVazias(page);
  await page.route(/\/v1\/passagens\?/, (route) =>
    route.fulfill({ json: { ...passagensComAlertas(), desatualizado: false } }),
  );
  await page.reload();

  const sino = page.getByRole('button', { name: 'Alertas: nenhum' });
  await expect(sino.locator('.MuiBadge-badge')).toHaveClass(/MuiBadge-invisible/);
  await sino.click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await expect(painel.getByText('Nenhum alerta agora. Tudo em dia!')).toHaveCount(0);
  await painel.getByRole('button', { name: /Passagem AAA → BBB/ }).click();
  await expect(page).toHaveURL(/\/passagens/);
});

test('o sino lê os alertas de novo ao voltar para o app depois de alguns minutos', async ({ page }) => {
  await entrarNoInicio(page);
  await semFontes(page);
  await financasVazias(page);
  await page.goto('/agenda');
  await expect(page.getByRole('button', { name: 'Alertas: nenhum' })).toBeVisible();

  await page.route(/\/v1\/passagens\?/, (route) => route.fulfill({ json: passagensComAlertas() }));
  await sairEVoltar(page, 3);
  await expect(page.getByRole('button', { name: 'Alertas: 1 novo' })).toBeVisible();
});

test('o Início e o sino dividem a mesma leitura dos avisos', async ({ page }) => {
  await entrarNoInicio(page);
  await expect(page.getByRole('button', { name: /^Alertas: / })).not.toHaveAccessibleName('Alertas: carregando');
  let leituras = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && /\/v1\/passagens\?/.test(r.url())) leituras++;
  });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Alertas: / })).not.toHaveAccessibleName('Alertas: carregando');
  await page.waitForTimeout(1000);
  expect(leituras).toBe(1);
});

function precosComAlertaDeOntemA950(precoDeAgora: number) {
  const agora = new Date().toISOString();
  const oferta = {
    em: agora,
    preco: precoDeAgora,
    loja: 'Loja Teste',
    fonte: 'KaBuM!',
    titulo: 'Console',
    url: null,
    cashback: null,
  };
  return {
    geradoEm: agora,
    intervaloHoras: 3,
    desatualizado: false,
    dias: 30,
    agrupamento: 'busca',
    minimoDaMedia: 8,
    produtos: [
      {
        id: 654,
        nome: 'PRODUTO SINO',
        ativo: true,
        termoBusca: 'console',
        deveConter: [],
        naoConter: [],
        precoAlvo: null,
        precoMinimo: null,
        quedaPct: 10,
        falhasSeguidas: 0,
        resumo: {
          ultimo: oferta,
          minimo: oferta,
          maximo: 1200,
          media30Dias: null,
          buscasDaMedia: 1,
          buscas: 1,
          fontes: [oferta],
          recente: true,
        },
        pontos: [],
      },
    ],
    alertas: [
      {
        produtoId: 654,
        produto: 'PRODUTO SINO',
        preco: 950,
        loja: 'Loja Velha',
        url: null,
        motivos: 'preço bom',
        em: new Date(Date.now() - 24 * 3_600_000).toISOString(),
      },
    ],
  };
}

for (const { caso, preco, avisa } of [
  { caso: 'some quando o preço passou do avisado', preco: 951, avisa: false },
  { caso: 'com o preço ainda bom abre a tela no produto', preco: 940, avisa: true },
])
  test(`alerta de preço ${caso}`, async ({ page }) => {
    await entrarNoInicio(page);
    await semFontes(page);
    await financasVazias(page);
    await page.route(/\/v1\/precos\?/, (route) => route.fulfill({ json: precosComAlertaDeOntemA950(preco) }));
    await page.reload();

    await page.getByRole('button', { name: 'Alertas: nenhum' }).click();
    const painel = page.getByRole('dialog', { name: 'Alertas' });
    if (!avisa) {
      await expect(painel.getByText('Nenhum alerta agora. Tudo em dia!')).toBeVisible();
      return;
    }
    await painel.getByRole('button', { name: /PRODUTO SINO por R\$\s940/ }).click();
    await expect(page.getByRole('heading', { name: 'PRODUTO SINO', exact: true })).toBeInViewport();
    await expect(page).toHaveURL(/\/precos$/);
  });
