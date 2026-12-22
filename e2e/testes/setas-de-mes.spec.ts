import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarCartao, criarCompra, criarPessoa, entrarComo } from './contasDeTeste';

const campo = (page: Page, nome: string) => page.getByRole('combobox', { name: nome, exact: true });
const proximo = (page: Page) => page.getByRole('button', { name: 'Próximo mês' });
const anterior = (page: Page) => page.getByRole('button', { name: 'Mês anterior' });
const compra = (page: Page, produto: string) =>
  page
    .locator('section', { has: page.getByRole('heading', { name: /^Transações/ }) })
    .getByText(new RegExp(`^${produto}$`, 'i'));

async function atrasarFiltros(page: Page, ms: number) {
  await page.route('**/v1/filtros/**', async (rota) => {
    await new Promise((pronto) => setTimeout(pronto, ms));
    await rota.continue();
  });
}

async function pessoaComTvDeFevereiroAAbril(page: Page) {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page);
  await criarCompra(page, pessoa, cartao, { produto: 'TV TESTE', fatura: '2031-02', parcelas: 3 });
  return { pessoa, cartao };
}

test('no cartão, a seta anda um mês, o endereço acompanha e ela desliga nas pontas', async ({ page }) => {
  const { pessoa } = await pessoaComTvDeFevereiroAAbril(page);
  await entrarComo(page, pessoa);
  await page.goto('/gestao-cartao?ano=2031&mes=2');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
  await expect(anterior(page)).toBeDisabled();

  await proximo(page).click();
  await expect(campo(page, 'Mês')).toHaveText('Março');
  await expect(page).toHaveURL(/ano=2031&mes=3/);
  await proximo(page).click();
  await expect(campo(page, 'Mês')).toHaveText('Abril');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
  await expect(proximo(page)).toBeDisabled();
  await anterior(page).click();
  await expect(campo(page, 'Mês')).toHaveText('Março');
});

test('no cartão, toques rápidos na seta andam um mês cada', async ({ page }) => {
  const { pessoa } = await pessoaComTvDeFevereiroAAbril(page);
  await entrarComo(page, pessoa);
  await page.goto('/gestao-cartao?ano=2031&mes=2');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
  await atrasarFiltros(page, 400);

  await proximo(page).click();
  await proximo(page).click();
  await expect(page).toHaveURL(/ano=2031&mes=4/);
  await expect(campo(page, 'Mês')).toHaveText('Abril');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
});

test('no cartão, a seta vira o ano e pula os meses sem parcelas', async ({ page }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page);
  await criarCompra(page, pessoa, cartao, { produto: 'SOFA TESTE', fatura: '2032-11' });
  await criarCompra(page, pessoa, cartao, { produto: 'MESA TESTE', fatura: '2034-03' });
  await entrarComo(page, pessoa);
  await page.goto('/gestao-cartao?ano=2032&mes=11');
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();

  await proximo(page).click();
  await expect(compra(page, 'MESA TESTE')).toBeVisible();
  await expect(page).toHaveURL(/ano=2034&mes=3/);
  await expect(proximo(page)).toBeDisabled();
  await anterior(page).click();
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();
  await expect(page).toHaveURL(/ano=2032&mes=11/);
});

async function pessoaComDoisAnosDeVariosMeses(page: Page) {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page);
  await criarCompra(page, pessoa, cartao, { produto: 'SOFA TESTE', fatura: '2032-09', parcelas: 3 });
  await criarCompra(page, pessoa, cartao, { produto: 'MESA TESTE', fatura: '2033-02', parcelas: 3 });
  await entrarComo(page, pessoa);
}

test('na virada de ano, avançar entra no primeiro mês e voltar entra no último', async ({ page }) => {
  await pessoaComDoisAnosDeVariosMeses(page);
  await page.goto('/gestao-cartao?ano=2032&mes=11');
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();

  await proximo(page).click();
  await expect(page).toHaveURL(/ano=2033&mes=2/);
  await expect(compra(page, 'MESA TESTE')).toBeVisible();
  await anterior(page).click();
  await expect(page).toHaveURL(/ano=2032&mes=11/);
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();
});

test('se a leitura do outro ano falha, a seta volta ao ano e ao mês em que estava e avisa', async ({ page }) => {
  await pessoaComDoisAnosDeVariosMeses(page);
  await page.goto('/gestao-cartao?ano=2032&mes=11');
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();
  await page.route('**/v1/filtros/meses**', (rota) => rota.fulfill({ status: 500, body: '{}' }));

  await proximo(page).click();
  await expect(page.getByText('Não foi possível carregar os meses.')).toBeVisible();
  await expect(campo(page, 'Ano')).toHaveText('2032');
  await expect(campo(page, 'Mês')).toHaveText('Novembro');
  await expect(page).toHaveURL(/ano=2032&mes=11/);
  await expect(compra(page, 'SOFA TESTE')).toBeVisible();

  await page.unroute('**/v1/filtros/meses**');
  await proximo(page).click();
  await expect(page).toHaveURL(/ano=2033&mes=2/);
});

test('trocar de mês mantém o cartão, e volta para Todos quando ele não tem compras no mês', async ({ page }) => {
  const { pessoa, cartao } = await pessoaComTvDeFevereiroAAbril(page);
  const outro = await criarCartao(page);
  await criarCompra(page, pessoa, outro, { produto: 'LIVRO TESTE', fatura: '2031-04' });
  await entrarComo(page, pessoa);
  await page.goto(`/gestao-cartao?ano=2031&mes=2&cartao=${encodeURIComponent(cartao.nome)}`);
  await expect(campo(page, 'Cartão')).toHaveText(cartao.nome);

  await proximo(page).click();
  await expect(page).toHaveURL(/mes=3/);
  await expect(campo(page, 'Cartão')).toHaveText(cartao.nome);
  await campo(page, 'Mês').click();
  await page.getByRole('option', { name: 'Abril', exact: true }).click();
  await expect(page).toHaveURL(/mes=4/);
  await expect(campo(page, 'Cartão')).toHaveText(cartao.nome);
  await expect(compra(page, 'TV TESTE')).toBeVisible();
  await expect(compra(page, 'LIVRO TESTE')).toHaveCount(0);

  await campo(page, 'Cartão').click();
  await page.getByRole('option', { name: outro.nome, exact: true }).click();
  await expect(compra(page, 'LIVRO TESTE')).toBeVisible();
  await anterior(page).click();
  await expect(page).toHaveURL(/mes=3/);
  await expect(campo(page, 'Cartão')).toHaveText('Todos');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
});

test('se a troca de mês falha, o cartão fica no mês em que estava e avisa', async ({ page }) => {
  const { pessoa } = await pessoaComTvDeFevereiroAAbril(page);
  await entrarComo(page, pessoa);
  await page.goto('/gestao-cartao?ano=2031&mes=2');
  await expect(compra(page, 'TV TESTE')).toBeVisible();
  await page.route('**/v1/filtros/cartoes**', (rota) => rota.fulfill({ status: 500, body: '{}' }));

  await proximo(page).click();
  await expect(page.getByText('Não foi possível carregar os cartões.')).toBeVisible();
  await expect(campo(page, 'Mês')).toHaveText('Fevereiro');
  await expect(page).toHaveURL(/mes=2/);
  await expect(compra(page, 'TV TESTE')).toBeVisible();

  await page.unroute('**/v1/filtros/cartoes**');
  await proximo(page).click();
  await expect(page).toHaveURL(/mes=3/);
});

test('em finanças, a seta anda um mês por toque e vira o ano', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-financeira?ano=2031&mes=2');
  await expect(campo(page, 'Mês')).toHaveText('Fevereiro');
  await anterior(page).click();
  await anterior(page).click();
  await expect(page).toHaveURL(/ano=2030&mes=12/);
  await expect(campo(page, 'Mês')).toHaveText('Dezembro');
  await expect(campo(page, 'Ano')).toHaveText('2030');
  await proximo(page).click();
  await expect(page).toHaveURL(/ano=2031&mes=1/);
});

test('em finanças, a seta desliga nas pontas da lista de anos', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-financeira?ano=2090&mes=12');
  await expect(anterior(page)).toBeEnabled();
  await expect(proximo(page)).toBeDisabled();
  await page.goto('/gestao-financeira?ano=2001&mes=1');
  await expect(proximo(page)).toBeEnabled();
  await expect(anterior(page)).toBeDisabled();
});
