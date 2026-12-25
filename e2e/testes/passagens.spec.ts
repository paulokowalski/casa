import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

function daquiA(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Valor mostrado na seção de configuração da rota (lista dt/dd). */
function valor(cartao: Locator, rotulo: string): Locator {
  return cartao.locator(`dt:text-is("${rotulo}") + dd`);
}

/** A configuração (dl) do cartão da rota: o ancestral mais próximo do título que tem uma lista dt/dd. */
function cartaoDa(page: Page, nome: string): Locator {
  return page.getByRole('heading', { name: nome, exact: true }).locator('xpath=ancestor::*[.//dl][1]//dl');
}

test('cria rota com preço-alvo no formato brasileiro, pausa e remove', async ({ page }) => {
  await entrar(page);
  await page.goto('/passagens');

  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  const form = page.getByRole('dialog', { name: 'Nova rota' });
  const nome = `Rota E2E ${unico()}`;
  // sem nome, aeroportos e data de ida o botão fica travado (antes só a API barrava)
  await expect(form.getByRole('button', { name: 'Criar rota' })).toBeDisabled();
  await form.getByLabel('Nome').fill(nome);
  await form.getByLabel('Origem').fill('FOR');
  await form.getByLabel('Destino').fill('gru, cgh');
  await form.getByLabel('Ida', { exact: true }).fill(daquiA(60));
  await form.getByLabel('Volta', { exact: true }).fill(daquiA(67));
  await form.getByLabel('Escalas').click();
  await page.getByRole('option', { name: 'Só direto' }).click();
  await form.getByLabel('Adultos').click();
  await page.getByRole('option', { name: '2', exact: true }).click();

  // preço inválido ou com centavos mostra o erro no campo e trava o botão (antes "1500,50" virava 150050)
  const preco = form.getByLabel('Preço-alvo (R$)');
  const criar = form.getByRole('button', { name: 'Criar rota' });
  await preco.fill('1500,5,0');
  await expect(form.getByText('Valor inválido. Ex.: 1.500')).toBeVisible();
  await expect(criar).toBeDisabled();
  await preco.fill('1.500,50');
  await expect(form.getByText('Sem centavos: o alerta compara reais inteiros')).toBeVisible();
  await expect(criar).toBeDisabled();

  await preco.fill('1.500,00');
  await form.getByRole('button', { name: 'Criar rota' }).click();
  await expect(form).toBeHidden();

  const cartao = cartaoDa(page, nome);
  await expect(valor(cartao, 'Destino')).toHaveText('GRU, CGH');
  await expect(valor(cartao, 'Escalas')).toHaveText('só direto');
  await expect(valor(cartao, 'Passageiros')).toHaveText('2 adultos');
  await expect(valor(cartao, 'Preço-alvo')).toHaveText(/^R\$\s1\.500$/);
  await expect(valor(cartao, 'O preço inclui')).toHaveText('Total para 2 passageiros');

  // pausar: sai das ativas e aparece em "Rotas pausadas"
  await page.getByRole('button', { name: `Ações da rota ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Pausar monitoramento' }).click();
  // a rota pausada vira uma linha da lista (texto), não mais um cartão com título
  await expect(page.getByRole('heading', { name: 'Rotas pausadas' })).toBeVisible();
  await expect(page.getByRole('heading', { name: nome, exact: true })).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Ações da rota ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Retomar monitoramento' }).click();
  await expect(page.getByRole('heading', { name: nome, exact: true })).toBeVisible();

  // remover
  await page.getByRole('button', { name: `Ações da rota ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Remover' }).click();
  const confirmar = page.getByRole('dialog', { name: 'Remover rota' });
  await confirmar.getByRole('button', { name: 'Remover' }).click();
  await expect(confirmar).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toHaveCount(0);
});

test('reabrir o formulário de rota descarta o que não foi salvo e a edição traz a rota escolhida', async ({ page }) => {
  await entrar(page);
  await page.goto('/passagens');
  const nome = `Rota E2E ${unico()}`;

  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  const nova = page.getByRole('dialog', { name: 'Nova rota' });
  await nova.getByLabel('Nome').fill(nome);
  await nova.getByLabel('Origem').fill('FOR');
  await nova.getByLabel('Destino').fill('GRU');
  await nova.getByLabel('Ida', { exact: true }).fill(daquiA(30));
  await nova.getByRole('button', { name: 'Criar rota' }).click();
  await expect(nova).toBeHidden();

  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  await nova.getByLabel('Nome').fill('Rascunho que não foi salvo');
  await nova.getByRole('button', { name: 'Cancelar' }).click();
  await expect(nova).toBeHidden();
  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  await expect(nova.getByLabel('Nome')).toHaveValue('');
  await nova.getByRole('button', { name: 'Cancelar' }).click();

  await page.getByRole('button', { name: `Ações da rota ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  const edicao = page.getByRole('dialog', { name: 'Editar rota' });
  await expect(edicao.getByLabel('Nome')).toHaveValue(nome);
  await edicao.getByLabel('Nome').fill('Nome mudado sem salvar');
  await edicao.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: `Ações da rota ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await expect(edicao.getByLabel('Nome')).toHaveValue(nome);
  await edicao.getByRole('button', { name: 'Cancelar' }).click();

  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  await expect(nova.getByLabel('Nome')).toHaveValue('');
});

const haHoras = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

function rotaFalsa(id: number, nome: string, campos: object = {}) {
  return {
    id,
    nome,
    ativa: true,
    vencida: false,
    primeiraIda: '2099-03-10',
    trintaDias: null,
    validadeMinutos: 1440,
    origem: ['AAA'],
    destino: ['BBB', 'CCC'],
    datas: [{ ida: '2099-03-10', volta: null }],
    janela: null,
    somenteIda: true,
    precoAlvo: 1000,
    maxEscalas: 1,
    quedaPct: 25,
    adultos: 2,
    criancas: 1,
    bebesAssento: 0,
    bebesColo: 1,
    ...campos,
  };
}

function serieFalsa(rota: string, destino: string, preco: number, horas: number, campos: object = {}) {
  const ultimo = { em: haHoras(horas), preco, cias: 'Cia Teste', escalas: 0 };
  return {
    rota,
    origem: 'AAA',
    destino,
    ida: '2099-03-10',
    volta: null,
    url: 'https://exemplo.test/voo',
    pontos: [ultimo],
    ultimo,
    recente: horas <= 24,
    minimo: ultimo,
    maximo: preco,
    media: 1500,
    buscasDaMedia: 12,
    buscas: 12,
    ...campos,
  };
}

async function painelFalso(page: Page, campos: object) {
  const json = {
    geradoEm: haHoras(1),
    intervaloHoras: 6,
    moeda: 'BRL',
    desatualizado: false,
    semPrecoDesde: null,
    buscasPorRodada: 30,
    minimoDaMedia: 10,
    dias: 30,
    agrupamento: 'busca',
    rotas: [],
    historico: [],
    alertas: [],
    ...campos,
  };
  await page.route(/\/v1\/passagens\?/, (route) => route.fulfill({ json }));
}

test('preço antigo não vira o melhor de agora e aparece no fim da tabela @computador', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, {
    rotas: [rotaFalsa(1, 'Rota Idade')],
    historico: [
      serieFalsa('Rota Idade', 'BBB', 400, 72),
      serieFalsa('Rota Idade', 'CCC', 1400, 3, { media: null, buscasDaMedia: 6 }),
    ],
  });
  await page.goto('/passagens');

  await expect(page.getByText('AAA→CCC · Cia Teste · visto há 3 h')).toBeVisible();
  await expect(page.getByText('AAA→CCC · ainda sem média (6 de 10 buscas)')).toBeVisible();
  await expect(page.getByText(/^\+R\$\s400$/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vale olhar agora' })).toBeHidden();
  await expect(page.getByText(/^sem preço recente/)).toHaveCount(1);
  await expect(valor(cartaoDa(page, 'Rota Idade'), 'O preço inclui')).toHaveText(
    'Total para 3 passageiros, criança contada como adulto, sem a taxa do bebê de colo',
  );
  const tabela = (await page.getByText(/AAA → (BBB|CCC)/).allInnerTexts()).filter((t) => /^AAA → \w{3}$/.test(t));
  expect(tabela).toEqual(['AAA → CCC', 'AAA → BBB']);
  const cortadas = await page
    .getByRole('table')
    .evaluateAll((tabelas) => tabelas.filter((t) => t.scrollWidth > (t.parentElement?.clientWidth ?? 0)).length);
  expect(cortadas).toBe(0);
  await expect(page.getByText(/^visto há 3 dias/)).toBeVisible();
});

test('rota com as datas vencidas sai das monitoradas e só pode ser editada ou removida @computador', async ({
  page,
}) => {
  await entrar(page);
  await painelFalso(page, {
    semPrecoDesde: '2026-12-20T12:00:00Z',
    rotas: [
      rotaFalsa(1, 'Rota Vencida', { vencida: true }),
      rotaFalsa(2, 'Rota Vencida Pausada', { vencida: true, ativa: false }),
      rotaFalsa(3, 'Rota Pausada', { ativa: false }),
    ],
  });
  await page.goto('/passagens');

  await expect(page.getByText(/^O robô está rodando, mas não acha preços desde 20\/12/)).toBeVisible();
  await expect(page.getByText('Nenhuma rota sendo monitorada.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rotas com as datas vencidas' })).toBeVisible();
  for (const nome of ['Rota Vencida', 'Rota Vencida Pausada']) {
    await expect(page.getByText(nome, { exact: true })).toHaveCount(1);
    await page.getByRole('button', { name: `Ações da rota ${nome}`, exact: true }).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Editar', 'Remover']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem')).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Ações da rota Rota Pausada', exact: true }).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Editar', 'Retomar monitoramento', 'Remover']);
});

test('se a API recusa a pausa, a tela mostra o motivo e a rota continua onde estava', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, { rotas: [rotaFalsa(5, 'Rota Recusada')] });
  const pedidos: unknown[] = [];
  await page.route(/\/v1\/passagens\/rotas\/5\/ativa$/, (route) => {
    pedidos.push(route.request().postDataJSON());
    return route.fulfill({ status: 400, json: { mensagem: 'Recusado no teste' } });
  });
  await page.goto('/passagens');
  await page.getByRole('button', { name: 'Ações da rota Rota Recusada' }).click();
  await page.getByRole('menuitem', { name: 'Pausar monitoramento' }).click();
  await expect(page.getByText(/Recusado no teste/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rota Recusada', exact: true })).toBeVisible();
  expect(pedidos).toEqual([{ ativa: false }]);
});

test('abrir com a rota no endereço rola até o cartão dela e limpa o endereço', async ({ page }) => {
  await entrar(page);
  const nomes = ['Rota Um', 'Rota Dois', 'Rota Três', 'Rota Quatro'];
  await painelFalso(page, {
    rotas: nomes.map((nome, i) => rotaFalsa(i + 1, nome)),
    historico: nomes.map((nome) => serieFalsa(nome, 'BBB', 1400, 1)),
  });
  await page.goto('/passagens?rota=3');
  await expect(page.getByRole('heading', { name: 'Rota Três', exact: true })).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Rota Um', exact: true })).not.toBeInViewport();
  await expect(page).toHaveURL(/\/passagens$/);

  await page.goto('/passagens?rota=999');
  await expect(page.getByRole('heading', { name: 'Rota Um', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/passagens$/);
});

test('período flexível diz quantas combinações gera e quantas o robô busca por rodada', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, {});
  await page.goto('/passagens');
  await page.getByRole('button', { name: 'Nova rota' }).first().click();
  const form = page.getByRole('dialog', { name: 'Nova rota' });
  await form.getByRole('button', { name: 'Período flexível' }).click();
  await expect(form.getByText(/combinaç/)).toHaveCount(0);
  await form.getByLabel('Origem').fill('AAA');
  await form.getByLabel('Destino').fill('BBB, CCC');
  await form.getByLabel('Ida a partir de').fill(daquiA(10));
  await form.getByLabel('Ida até').fill(daquiA(69));
  await expect(form.getByText('360 combinações; o robô sorteia 30 delas em cada rodada.')).toBeVisible();
  const maximo = form.getByLabel('até (dias)');
  await maximo.press('End');
  await maximo.press('Backspace');
  await expect(maximo).toHaveValue('');
  expect(await form.getByText(/combinaç|Nenhuma ida/).count()).toBe(0);
  await maximo.press('6');
  await expect(form.getByText('240 combinações; o robô sorteia 30 delas em cada rodada.')).toBeVisible();
  await form.getByLabel('Só ida').check();
  await expect(form.getByText('120 combinações; o robô sorteia 30 delas em cada rodada.')).toBeVisible();
});

const TRINTA_DIAS = { menor: 880, maior: 1400, media: 1200, dias: 20 };

const cartaoInteiro = (page: Page, nome: string) => page.locator('[id^="rota-"]').filter({ hasText: nome });

test('cada rota diz se vale comprar agora, com os números @computador', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, {
    rotas: [
      rotaFalsa(1, 'Rota Boa', { precoAlvo: null, trintaDias: TRINTA_DIAS, primeiraIda: daquiA(45) }),
      rotaFalsa(2, 'Rota Alvo', { trintaDias: TRINTA_DIAS, primeiraIda: daquiA(1) }),
      rotaFalsa(3, 'Rota Nova', { precoAlvo: null, trintaDias: { ...TRINTA_DIAS, dias: 3 }, primeiraIda: daquiA(0) }),
      rotaFalsa(4, 'Rota Antiga', { trintaDias: TRINTA_DIAS }),
    ],
    historico: [
      serieFalsa('Rota Boa', 'BBB', 1300, 1),
      serieFalsa('Rota Boa', 'CCC', 1000, 1),
      serieFalsa('Rota Alvo', 'BBB', 1000, 1),
      serieFalsa('Rota Nova', 'BBB', 900, 1),
      serieFalsa('Rota Antiga', 'BBB', 900, 72),
    ],
  });
  await page.goto('/passagens');

  const resposta = (nome: string) => cartaoInteiro(page, nome).getByRole('region', { name: 'Vale comprar agora?' });
  await expect(resposta('Rota Boa')).toHaveText(
    /^BomR\$\s1\.000; em 30 dias, o melhor preço do dia foi de R\$\s880 a R\$\s1\.400\. Faltam 45 dias para a primeira ida\.$/,
  );
  await expect(resposta('Rota Alvo')).toHaveText(/^No alvoR\$\s1\.000; .*Falta 1 dia para a primeira ida\.$/);
  await expect(resposta('Rota Nova')).toHaveText(
    /^Ainda sem base para dizerR\$\s900; há 3 dias com preço, de 7 para comparar\.$/,
  );
  await expect(page.getByRole('heading', { name: 'Rota Antiga', exact: true })).toBeVisible();
  expect(await resposta('Rota Antiga').count()).toBe(0);
});

const janelaFalsa = { inicio: '2099-03-01', fim: '2099-03-31', duracao: [5, 7] };
const marco = (dia: number) => `2099-03-${String(dia).padStart(2, '0')}`;

test('período flexível mostra as datas mais baratas e o voo de cada uma @computador', async ({ page }) => {
  await entrar(page);
  const idas = Array.from({ length: 14 }, (_, i) =>
    serieFalsa('Rota Flexível', 'BBB', 2000 - i * 50, 1, { ida: marco(i + 1), volta: marco(i + 6) }),
  );
  await painelFalso(page, {
    rotas: [
      rotaFalsa(1, 'Rota Flexível', { datas: [], janela: janelaFalsa, somenteIda: false }),
      rotaFalsa(2, 'Rota Fixa'),
      rotaFalsa(3, 'Rota Uma Ida', { datas: [], janela: janelaFalsa }),
    ],
    historico: [
      ...idas,
      serieFalsa('Rota Flexível', 'CCC', 900, 2, {
        ida: marco(3),
        volta: marco(10),
        url: 'https://exemplo.test/mais-barato',
      }),
      serieFalsa('Rota Flexível', 'CCC', 100, 72, { ida: marco(20), volta: marco(27) }),
      serieFalsa('Rota Fixa', 'BBB', 900, 1),
      serieFalsa('Rota Fixa', 'BBB', 950, 1, { ida: marco(11) }),
      serieFalsa('Rota Uma Ida', 'BBB', 900, 1),
    ],
  });
  await page.goto('/passagens');

  const secao = cartaoInteiro(page, 'Rota Flexível').getByRole('region', { name: 'Melhores datas' });
  const botoes = secao.locator('button[aria-pressed]');
  await expect(botoes).toHaveCount(12);
  await expect(botoes.first()).toHaveText(/^ter, 03\/03R\$\s900mais barata$/);
  await expect(secao.getByText('mais barata', { exact: true })).toHaveCount(1);
  expect(await page.getByRole('region', { name: 'Melhores datas' }).count()).toBe(1);

  const sobra = await botoes.evaluateAll((lista) =>
    lista.filter((b) => b.clientHeight < 44 || b.scrollWidth > b.clientWidth).map((b) => b.textContent),
  );
  expect(sobra).toEqual([]);

  await botoes.first().click();
  await expect(botoes.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(secao.getByText(/^AAA → CCC · R\$\s900$/)).toBeVisible();
  await expect(secao.getByText('03/03/2099 – 10/03/2099 · 7 dias · Cia Teste · direto · visto há 2 h')).toBeVisible();
  await expect(secao.getByRole('link', { name: 'Ver o voo' })).toHaveAttribute(
    'href',
    'https://exemplo.test/mais-barato',
  );
  await botoes.nth(1).click();
  await expect(secao.getByText(/^AAA → BBB · R\$/)).toBeVisible();
  await expect(secao.getByRole('link')).toHaveCount(1);
  await botoes.nth(1).click();
  await expect(secao.getByRole('link')).toHaveCount(0);

  await secao.getByRole('button', { name: 'Ver todas as 14 datas' }).click();
  await expect(botoes).toHaveCount(14);
  await expect(botoes.first()).toHaveText(/^dom, 01\/03/);
  await secao.getByRole('button', { name: 'Mostrar só as 12 mais baratas' }).click();
  await expect(botoes).toHaveCount(12);
});

test('o gráfico começa com uma linha só e compara os trechos quando se pede @computador', async ({ page }) => {
  await entrar(page);
  const pontos = (...precos: [number, number][]) =>
    precos.map(([horas, preco]) => ({ em: haHoras(horas), preco, cias: 'Cia Teste', escalas: 0 }));
  await painelFalso(page, {
    rotas: [rotaFalsa(1, 'Rota Gráfico'), rotaFalsa(2, 'Rota Um Trecho')],
    historico: [
      serieFalsa('Rota Gráfico', 'BBB', 1500, 1, { pontos: pontos([20, 1100], [1, 1500]) }),
      serieFalsa('Rota Gráfico', 'CCC', 1300, 1, { pontos: pontos([20, 1200], [1, 1300]) }),
      serieFalsa('Rota Um Trecho', 'BBB', 1500, 1, { pontos: pontos([20, 1100], [1, 1500]) }),
    ],
  });
  await page.goto('/passagens');

  const grafico = cartaoInteiro(page, 'Rota Gráfico').getByRole('region', { name: 'Histórico de preços' });
  const linhas = grafico.locator('.recharts-line');
  await expect(grafico.getByRole('heading', { name: 'Melhor preço da rota' })).toBeVisible();
  await expect(linhas).toHaveCount(1);
  const area = grafico.locator('.recharts-surface').first();
  await area.scrollIntoViewIfNeeded();
  const caixa = await area.boundingBox();
  if (!caixa) throw new Error('gráfico sem tamanho');
  await area.hover({ position: { x: caixa.width - 20, y: caixa.height / 2 } });
  await expect(grafico.locator('.recharts-tooltip-wrapper')).toContainText('AAA→CCC 10/03 só ida');
  await expect(grafico.locator('.recharts-tooltip-wrapper')).toContainText(/R\$\s1\.300/);

  const comparar = grafico.getByRole('button', { name: 'Comparar trechos' });
  await expect(comparar).toHaveAttribute('aria-pressed', 'false');
  await comparar.click();
  await expect(comparar).toHaveAttribute('aria-pressed', 'true');
  await expect(linhas).toHaveCount(2);
  await expect(grafico.getByText('AAA→BBB 10/03 só ida')).toBeVisible();
  await expect(grafico.getByRole('heading', { name: 'Preço de cada trecho' })).toBeVisible();
  await comparar.click();
  await expect(linhas).toHaveCount(1);

  const deUmTrecho = cartaoInteiro(page, 'Rota Um Trecho').getByRole('region', { name: 'Histórico de preços' });
  await expect(deUmTrecho.locator('.recharts-line')).toHaveCount(1);
  expect(await deUmTrecho.getByRole('button').count()).toBe(0);
});
