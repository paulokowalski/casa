import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarCartao, criarCompra, criarPessoa, entrarComo } from './contasDeTeste';

const outrosMeses = (page: Page) => page.getByRole('region', { name: /^Em outros meses/ });
const buscar = (page: Page, texto: string) => page.getByRole('textbox', { name: 'Buscar transação' }).fill(texto);
const naTabela = (page: Page, produto: string) =>
  page
    .locator('section', { has: page.getByRole('heading', { name: /^Transações/ }) })
    .getByText(new RegExp(`^${produto}$`, 'i'));

const NOME_LONGO = 'ARMARIO TESTE COM UM NOME MUITO COMPRIDO PARA CABER NUMA LINHA SO DO CELULAR';

async function entrarComCompras(page: Page) {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page);
  const outro = await criarCartao(page);
  await criarCompra(page, pessoa, cartao, { produto: 'CAFÉ TESTE', fatura: '2031-02', parcelas: 3 });
  await criarCompra(page, pessoa, cartao, { produto: NOME_LONGO, fatura: '2030-05' });
  await criarCompra(page, pessoa, outro, { produto: 'LIVRO TESTE', fatura: '2031-08' });
  await entrarComo(page, pessoa);
  return outro;
}

test('a busca acha a compra de outro mês e abre a primeira fatura dela', async ({ page }) => {
  await entrarComCompras(page);
  await page.goto('/gestao-cartao?ano=2031&mes=8');
  await expect(naTabela(page, 'LIVRO TESTE')).toBeVisible();
  await buscar(page, 'c');
  await expect(outrosMeses(page)).toHaveCount(0);

  await buscar(page, 'cafe');
  await expect(outrosMeses(page)).toContainText('Em outros meses (1)');
  await expect(outrosMeses(page)).toContainText('01/02/2031');
  await expect(outrosMeses(page)).toContainText('3x');
  await outrosMeses(page)
    .getByRole('button', { name: /café teste/i })
    .click();

  await expect(page).toHaveURL(/ano=2031&mes=2/);
  await expect(naTabela(page, 'CAFÉ TESTE')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Buscar transação' })).toHaveValue('cafe');
  await expect(outrosMeses(page)).toHaveCount(0);
});

test('abrir a compra de outro ano limpa os filtros que a esconderiam', async ({ page }) => {
  await entrarComCompras(page);
  await page.goto('/gestao-cartao?ano=2031&mes=2');
  await expect(naTabela(page, 'CAFÉ TESTE')).toBeVisible();
  await page.getByRole('combobox', { name: 'Parcelas' }).click();
  await page.getByRole('option', { name: 'Sem as que terminam no mês' }).click();
  await page.getByRole('button', { name: 'Estornos' }).click();
  await buscar(page, 'armario');
  await outrosMeses(page).getByRole('button').click();

  await expect(page).toHaveURL(/ano=2030&mes=5/);
  await expect(naTabela(page, NOME_LONGO)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Parcelas' })).toHaveText('Todas');
  await expect(page.getByRole('button', { name: 'Estornos' })).toHaveAttribute('aria-pressed', 'false');
});

test('a busca em outros meses respeita o cartão do filtro', async ({ page }) => {
  const outro = await entrarComCompras(page);
  await page.goto(`/gestao-cartao?ano=2031&mes=8&cartao=${encodeURIComponent(outro.nome)}`);
  await expect(page.getByRole('combobox', { name: 'Cartão', exact: true })).toHaveText(outro.nome);
  await expect(naTabela(page, 'LIVRO TESTE')).toBeVisible();
  await buscar(page, 'teste');
  await expect(naTabela(page, 'LIVRO TESTE')).toBeVisible();
  await expect(outrosMeses(page)).toHaveCount(0);
});

test('se abrir o outro mês falha, avisa e continua no mês e na busca', async ({ page }) => {
  await entrarComCompras(page);
  await page.goto('/gestao-cartao?ano=2031&mes=8');
  await expect(naTabela(page, 'LIVRO TESTE')).toBeVisible();
  await buscar(page, 'armario');
  await page.route('**/v1/filtros/meses**', (rota) => rota.fulfill({ status: 500, body: '{}' }));
  await outrosMeses(page).getByRole('button').click();
  await expect(page.getByText('Não foi possível carregar os meses.')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Mês', exact: true })).toHaveText('Agosto');
  await expect(outrosMeses(page)).toBeVisible();
});

test('no celular, nome longo em outros meses não rola a tela e a linha é fácil de tocar', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrarComCompras(page);
  await page.goto('/gestao-cartao?ano=2031&mes=8');
  await expect(naTabela(page, 'LIVRO TESTE')).toBeVisible();
  await buscar(page, 'armario');
  const linha = outrosMeses(page).getByRole('button');
  await expect(linha).toBeVisible();
  expect((await linha.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
