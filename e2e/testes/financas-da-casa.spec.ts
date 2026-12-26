import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import {
  criarCartao,
  criarCompra,
  criarConta,
  criarPessoa,
  entrarComo,
  idDaCategoria,
  mesDistante,
  segurar,
  type CartaoDeTeste,
  type PessoaDeTeste,
} from './contasDeTeste';

test.describe.configure({ mode: 'serial' });

const MESES_ADIANTE = 3;
const MES = mesDistante(MESES_ADIANTE);
const FATURA = `${MES.ano}-${String(MES.mes).padStart(2, '0')}`;
const ENDERECO_DA_CASA = `/gestao-financeira?ano=${MES.ano}&mes=${MES.mes}&pessoa=casa`;
const CATEGORIA = 'E2E CATEGORIA';
const LISTA_DE_CATEGORIAS = /\/v1\/categorias$/;

interface CasaDeTeste {
  ana: PessoaDeTeste;
  beto: PessoaDeTeste;
  cartao: CartaoDeTeste;
}

async function soEstasPessoas(page: Page, pessoas: PessoaDeTeste[]) {
  const ids = pessoas.map((p) => p.id);
  await page.route(/\/v1\/pessoas$/, async (rota) => {
    if (rota.request().method() !== 'GET') return rota.fallback();
    const resposta = await rota.fetch();
    const todas = (await resposta.json()) as { id: number }[];
    return rota.fulfill({ response: resposta, json: todas.filter((p) => ids.includes(p.id)) });
  });
}

async function comClassificacao(page: Page, grupos: Record<string, string> = {}) {
  await page.route(LISTA_DE_CATEGORIAS, async (rota) => {
    const resposta = await rota.fetch();
    const todas = (await resposta.json()) as { nome: string }[];
    return rota.fulfill({ response: resposta, json: todas.map((c) => ({ ...c, grupo: grupos[c.nome] ?? null })) });
  });
}

async function criarCasa(page: Page, rendas = { ana: 7000, beto: 5000 }): Promise<CasaDeTeste> {
  await entrar(page);
  const ana = await criarPessoa(page, { renda: rendas.ana });
  const beto = await criarPessoa(page, { renda: rendas.beto });
  const cartao = await criarCartao(page, 10);
  await criarConta(page, ana.id, { descricao: 'Escola E2E', valor: 1000, meses: MESES_ADIANTE, dia: 5 });
  await criarConta(page, beto.id, { descricao: 'Internet E2E', valor: 400, meses: MESES_ADIANTE, dia: 6 });
  await criarCompra(page, ana, cartao, { produto: 'COMPRA DA ANA', fatura: FATURA });
  await criarCompra(page, beto, cartao, { produto: 'COMPRA DO BETO', fatura: FATURA });
  await soEstasPessoas(page, [ana, beto]);
  await comClassificacao(page);
  return { ana, beto, cartao };
}

const painel = (page: Page) => page.getByRole('region', { name: 'Indicadores do mês' });
const porPessoa = (page: Page) => page.getByRole('region', { name: 'Por pessoa' });
const previsao = (page: Page) => page.getByRole('region', { name: 'Custo e sobra previstos' });
async function abrirAnalise(page: Page) {
  await expect(painel(page)).toContainText(/R\$\s\d/);
  await page.getByRole('tab', { name: 'Análise' }).click();
}
const faixaDaRegra = (page: Page, nome: string) => page.getByText(nome, { exact: true }).locator('xpath=../../..');
const foto = (page: Page, nome: string) =>
  page.screenshot({ path: `e2e/.saida/casa-${nome}-${test.info().project.name}.png`, fullPage: true });

const segurarMes = (page: Page, mes: string) =>
  segurar(page, /\/v1\/contas\/lancamentos\?/, (pedido) => pedido.get('ate') === mes);

async function escolherPessoa(page: Page, opcao: string) {
  await page.getByRole('combobox', { name: 'Pessoa' }).click();
  await page.getByRole('option', { name: opcao }).click();
}

test('a visão da casa soma todos, une a fatura do mesmo cartão e diz de quem é cada conta', async ({ page }) => {
  const { ana, beto, cartao } = await criarCasa(page);
  await page.goto(`/gestao-financeira?ano=${MES.ano}&mes=${MES.mes}&pessoa=${ana.id}`);
  await expect(painel(page)).toContainText('Total do mêsR$ 1.300,00');

  await escolherPessoa(page, 'Casa (todos)');
  await expect(page).toHaveURL(/pessoa=casa/);
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
  await expect(painel(page)).toContainText('R$ 10.000,00');
  await expect(page.getByLabel('Renda da casa')).toHaveValue('12.000,00');
  await expect(page.getByLabel('Renda da casa')).not.toBeEditable();

  await expect(page.getByText(`${ana.nome} · Só neste mês`)).toBeVisible();
  await expect(page.getByText(`${beto.nome} · Só neste mês`)).toBeVisible();
  await expect(page.getByText(`Fatura ${cartao.nome}`, { exact: true })).toHaveCount(1);
  await expect(page.getByText(`${ana.nome} e ${beto.nome} · 2 lançamentos`)).toBeVisible();
  await foto(page, 'contas');

  await page.reload();
  await expect(page).toHaveURL(/pessoa=casa/);
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
});

test('por pessoa mostra renda, gastos e sobra, e leva para o mês da pessoa', async ({ page }) => {
  const { ana, beto } = await criarCasa(page);
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);

  const linhaDaAna = porPessoa(page).getByRole('button', { name: `Ver só ${ana.nome}` });
  await expect(linhaDaAna).toContainText('R$ 7.000,00');
  await expect(linhaDaAna).toContainText('R$ 1.300,00');
  await expect(linhaDaAna).toContainText('R$ 5.700,00');
  await expect(porPessoa(page).getByRole('button', { name: `Ver só ${beto.nome}` })).toContainText('R$ 4.300,00');
  await foto(page, 'analise');

  await linhaDaAna.click();
  await expect(page).toHaveURL(new RegExp(`mes=${MES.mes}&pessoa=${ana.id}`));
  await expect(painel(page)).toContainText('Total do mêsR$ 1.300,00');
  await expect(porPessoa(page)).toHaveCount(0);
});

test('marcar a fatura e a conta como pagas na visão da casa vale na visão da pessoa', async ({ page }) => {
  const { beto, cartao } = await criarCasa(page);
  await page.goto(ENDERECO_DA_CASA);
  await page.getByRole('checkbox', { name: `Marcar Fatura ${cartao.nome} como paga` }).click();
  await expect(page.getByRole('checkbox', { name: `Desmarcar Fatura ${cartao.nome} como paga` })).toBeChecked();
  await page.getByRole('checkbox', { name: 'Marcar Internet E2E como paga' }).click();
  await expect(page.getByRole('checkbox', { name: 'Desmarcar Internet E2E como paga' })).toBeChecked();
  await expect(painel(page)).toContainText('R$ 1.000,00');

  await escolherPessoa(page, beto.nome);
  await expect(painel(page)).toContainText('Tudo pago');
  await expect(page.getByRole('checkbox', { name: `Desmarcar Fatura ${cartao.nome} como paga` })).toBeChecked();
});

test('classificar a categoria muda a regra 50/30/20 e fica salvo', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'grava no banco que os dois formatos usam ao mesmo tempo');
  await criarCasa(page);
  await page.unroute(LISTA_DE_CATEGORIAS);
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await expect(faixaDaRegra(page, 'Essenciais')).toContainText('R$ 1.400,00');
  await expect(faixaDaRegra(page, 'Estilo de vida')).toContainText('R$ 600,00');
  await expect(page.getByText(/R\$\s2\.000,00 em categorias sem classificação/)).toBeVisible();

  await page.getByRole('button', { name: 'Ajustar categorias' }).click();
  const escolha = page.getByRole('group', { name: `Classificação de ${CATEGORIA}` });
  await escolha.getByRole('button', { name: 'Essencial' }).click();
  await expect(escolha.getByRole('button', { name: 'Essencial' })).toHaveAttribute('aria-pressed', 'true');
  await expect(escolha.getByRole('button', { name: 'Essencial' })).toBeEnabled();
  await page.screenshot({ path: `e2e/.saida/casa-categorias-${test.info().project.name}.png` });
  await page.reload();
  await expect(faixaDaRegra(page, 'Essenciais')).toContainText('R$ 2.000,00');
  await expect(faixaDaRegra(page, 'Estilo de vida')).toContainText('R$ 0,00');
  await expect(page.getByText(/R\$\s1\.400,00 em categorias sem classificação/)).toBeVisible();

  await page.getByRole('button', { name: 'Ajustar categorias' }).click();
  await escolha.getByRole('button', { name: 'Sem classificação' }).click();
  await expect(escolha.getByRole('button', { name: 'Sem classificação' })).toBeEnabled();
  await page.reload();
  await expect(faixaDaRegra(page, 'Estilo de vida')).toContainText('R$ 600,00');
});

test('a mesma categoria na conta e no cartão é uma só e segue a classificação', async ({ page }) => {
  const { ana, cartao } = await criarCasa(page);
  const categoriaId = await idDaCategoria(page, 'Outros');
  await criarCompra(page, ana, cartao, { produto: 'COMPRA EM OUTROS', fatura: FATURA, categoriaId });
  await comClassificacao(page, { Outros: 'ESTILO_DE_VIDA', [CATEGORIA]: 'ESSENCIAL' });
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await expect(page.getByRole('img', { name: /^Outros \d+%, E2E CATEGORIA \d+%$/ })).toBeVisible();
  await expect(faixaDaRegra(page, 'Essenciais')).toContainText('R$ 600,00');
  await expect(faixaDaRegra(page, 'Estilo de vida')).toContainText('R$ 1.700,00');
  await expect(page.getByText('em categorias sem classificação')).toHaveCount(0);
});

test('se a classificação não puder ser salva, a escolha volta com aviso', async ({ page }) => {
  await criarCasa(page);
  await page.route(/\/v1\/categorias\/.+\/grupo$/, (r) => r.fulfill({ status: 500, json: { mensagem: 'Falhou E2E' } }));
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await page.getByRole('button', { name: 'Ajustar categorias' }).click();
  const escolha = page.getByRole('group', { name: `Classificação de ${CATEGORIA}` });
  await escolha.getByRole('button', { name: 'Essencial' }).click();
  await expect(page.getByText('Falhou E2E')).toBeVisible();
  await expect(escolha.getByRole('button', { name: 'Sem classificação' })).toHaveAttribute('aria-pressed', 'true');
});

test('sem a classificação das categorias vale a regra de sempre, com aviso e nova tentativa', async ({ page }) => {
  await criarCasa(page);
  await page.route(LISTA_DE_CATEGORIAS, (r) =>
    r.fulfill({ status: 503, json: { mensagem: 'Categorias fora do ar.' } }),
  );
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await expect(page.getByRole('alert').filter({ hasText: 'Categorias fora do ar.' })).toBeVisible();
  await expect(faixaDaRegra(page, 'Essenciais')).toContainText('R$ 1.400,00');
  await expect(page.getByRole('button', { name: 'Ajustar categorias' })).toHaveCount(0);

  await page.unroute(LISTA_DE_CATEGORIAS);
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('button', { name: 'Ajustar categorias' })).toBeVisible();
  await expect(page.getByText('Categorias fora do ar.')).toHaveCount(0);
});

test('avisa quem tem gasto e está sem renda', async ({ page }) => {
  const { beto } = await criarCasa(page, { ana: 7000, beto: 0 });
  await page.goto(ENDERECO_DA_CASA);
  await expect(page.getByText(`Sem renda informada: ${beto.nome}.`)).toBeVisible();
  await abrirAnalise(page);
  await expect(porPessoa(page).getByRole('button', { name: `Ver só ${beto.nome}` })).toContainText('Não informada');
});

test('na casa, as abas esperam o mês, que pode trazer o aviso de renda acima delas', async ({ page }) => {
  const { ana, beto } = await criarCasa(page, { ana: 7000, beto: 0 });
  await criarConta(page, ana.id, { descricao: 'Atrasada E2E', valor: 100, meses: -1, dia: 5 });
  const liberar = await segurarMes(page, FATURA);
  await page.goto(ENDERECO_DA_CASA);
  const analise = page.getByRole('tab', { name: 'Análise' });
  const aviso = page.getByText(`Sem renda informada: ${beto.nome}.`);

  await expect(page.getByRole('region', { name: 'Contas atrasadas' })).toBeVisible();
  expect(await analise.isVisible()).toBe(false);
  liberar();

  await expect(analise).toBeVisible();
  expect(await aviso.isVisible()).toBe(true);
});

test('na casa, trocar de mês esconde as abas até o mês novo chegar', async ({ page }) => {
  await criarCasa(page, { ana: 7000, beto: 0 });
  const seguinte = mesDistante(MESES_ADIANTE + 1);
  const liberar = await segurarMes(page, `${seguinte.ano}-${String(seguinte.mes).padStart(2, '0')}`);
  await page.goto(ENDERECO_DA_CASA);
  const analise = page.getByRole('tab', { name: 'Análise' });
  await expect(analise).toBeVisible();

  await page.getByRole('button', { name: 'Próximo mês' }).first().click();
  await expect(page).toHaveURL(new RegExp(`mes=${seguinte.mes}&`));
  await expect(analise).toBeHidden();
  liberar();

  await expect(analise).toBeVisible();
});

test('casa em que ninguém tem renda explica como informar', async ({ page }) => {
  await criarCasa(page, { ana: 0, beto: 0 });
  await page.goto(ENDERECO_DA_CASA);
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
  await expect(painel(page)).toContainText('Escolha a pessoa no filtro');
  await expect(page.getByLabel('Renda da casa')).toHaveValue('');
  await abrirAnalise(page);
  await expect(page.getByText('Ninguém tem renda informada neste mês.')).toBeVisible();
  await expect(page.getByText('Sem renda informada')).toHaveCount(0);
});

test('a previsão da casa soma todos e, na visão da pessoa, é só dela', async ({ page }) => {
  const { ana, beto, cartao } = await criarCasa(page);
  await criarConta(page, ana.id, { descricao: 'Curso E2E', valor: 120, meses: MESES_ADIANTE + 1, dia: 5 });
  await criarConta(page, beto.id, { descricao: 'Gás E2E', valor: 230, meses: MESES_ADIANTE + 1, dia: 6 });
  await criarConta(page, beto.id, { descricao: 'Seguro E2E', valor: 80, meses: MESES_ADIANTE + 2, dia: 6 });
  await criarCompra(page, ana, cartao, { produto: 'COMPRA EM DUAS VEZES', fatura: FATURA, parcelas: 2 });
  await criarCompra(page, beto, cartao, { produto: 'COMPRA EM TRÊS VEZES', fatura: FATURA, parcelas: 3 });
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await expect(previsao(page).getByText('600', { exact: true })).toBeVisible();
  await expect(previsao(page).getByText('180', { exact: true })).toBeVisible();
  await expect(previsao(page)).toContainText('renda líquida de R$ 12.000,00');

  await escolherPessoa(page, ana.nome);
  await expect(previsao(page).getByText('270', { exact: true })).toBeVisible();
  await expect(previsao(page).getByText('600', { exact: true })).toHaveCount(0);
  await expect(previsao(page).getByText('180', { exact: true })).toHaveCount(0);
});

test('se a previsão de uma pessoa falha, a casa avisa em vez de mostrar uma parte', async ({ page }) => {
  const { beto } = await criarCasa(page);
  const seguinte = mesDistante(MESES_ADIANTE + 1);
  const de = `${seguinte.ano}-${String(seguinte.mes).padStart(2, '0')}`;
  await page.route(
    ({ pathname, searchParams }) =>
      pathname.endsWith('/v1/contas/lancamentos') &&
      searchParams.get('pessoaId') === String(beto.id) &&
      searchParams.get('de') === de,
    (r) => r.fulfill({ status: 500, json: { mensagem: 'Falhou E2E' } }),
  );
  await page.goto(ENDERECO_DA_CASA);
  await abrirAnalise(page);
  await expect(previsao(page)).toContainText('Não foi possível carregar a previsão agora.');
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
});

test('se os dados de uma pessoa falham, mostra o erro em vez de uma soma incompleta', async ({ page }) => {
  const { beto } = await criarCasa(page);
  const contasDoBeto = new RegExp(String.raw`/v1/contas\?pessoaId=${beto.id}$`);
  await page.route(contasDoBeto, (r) => r.fulfill({ status: 500, json: { mensagem: 'Contas fora do ar.' } }));
  await page.goto(ENDERECO_DA_CASA);
  await expect(page.getByRole('alert').filter({ hasText: 'Contas fora do ar.' })).toBeVisible();
  await expect(painel(page)).toHaveCount(0);

  await page.unroute(contasDoBeto);
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
});

test('a resposta atrasada da casa não aparece na visão da pessoa', async ({ page }) => {
  const { ana, beto } = await criarCasa(page);
  let liberar = () => {};
  const espera = new Promise<void>((resolver) => (liberar = resolver));
  await page.route(new RegExp(String.raw`/v1/contas\?pessoaId=${beto.id}$`), async (r) => {
    await espera;
    await r.continue();
  });
  await page.goto(ENDERECO_DA_CASA);
  await escolherPessoa(page, ana.nome);
  await expect(painel(page)).toContainText('Total do mêsR$ 1.300,00');
  const atrasada = page.waitForResponse((r) => r.url().endsWith(`/v1/contas?pessoaId=${beto.id}`));
  liberar();
  await atrasada;
  await expect(painel(page)).toContainText('Total do mêsR$ 1.300,00');
  await expect(page.getByLabel('Renda líquida do mês')).toBeVisible();
});

test('nova conta na visão da casa pede a pessoa', async ({ page }) => {
  const { beto } = await criarCasa(page);
  await page.goto(ENDERECO_DA_CASA);
  await expect(painel(page)).toContainText('Total do mêsR$ 2.000,00');
  await page.getByRole('button', { name: 'Nova conta' }).filter({ visible: true }).first().click();
  const janela = page.getByRole('dialog', { name: 'Nova conta' });
  await janela.getByRole('radio', { name: /Uma vez/ }).click();
  await janela.getByLabel('Descrição').fill('Presente E2E');
  await janela
    .getByLabel(/^Valor/)
    .first()
    .fill('100,00');
  await janela.getByRole('button', { name: 'Salvar conta' }).click();
  await expect(janela.getByText('Selecione a pessoa.')).toBeVisible();

  await janela.getByRole('combobox', { name: 'Pessoa' }).click();
  await page.getByRole('option', { name: beto.nome }).click();
  await janela.getByRole('button', { name: 'Salvar conta' }).click();
  await expect(painel(page)).toContainText('Total do mêsR$ 2.100,00');
});

test('os atrasados da casa dizem de quem são', async ({ page }) => {
  const { ana, beto } = await criarCasa(page);
  await criarConta(page, ana.id, { descricao: 'Luz E2E', valor: 100, meses: -1, dia: 5 });
  await criarConta(page, beto.id, { descricao: 'Gás E2E', valor: 50, meses: -1, dia: 6 });
  await page.goto(ENDERECO_DA_CASA);
  const faixa = page.getByRole('region', { name: 'Contas atrasadas' });
  await expect(faixa).toContainText(/2 atrasadas: R\$\s150/);
  await faixa.getByRole('button', { name: 'Ver', exact: true }).click();
  await expect(faixa.getByText(new RegExp(`^${ana.nome} · Venceu em`))).toBeVisible();
  await expect(faixa.getByText(new RegExp(`^${beto.nome} · Venceu em`))).toBeVisible();
});

test('usuário comum não tem a visão da casa nem ajusta categorias', async ({ page }) => {
  const { ana } = await criarCasa(page);
  await entrarComo(page, ana);
  await page.goto(ENDERECO_DA_CASA);
  await expect(painel(page)).toContainText('Total do mêsR$ 1.300,00');
  await expect(page).not.toHaveURL(/pessoa=/);
  await abrirAnalise(page);
  await expect(faixaDaRegra(page, 'Essenciais')).toContainText('R$ 1.000,00');
  await expect(porPessoa(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ajustar categorias' })).toHaveCount(0);
});
