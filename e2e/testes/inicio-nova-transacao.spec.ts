import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarCartao, criarPessoa, entrarComo } from './contasDeTeste';

const novaTransacao = (page: Page) => page.getByRole('button', { name: 'Nova transação', exact: true });

async function entrarNoInicio(page: Page) {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page);
  await entrarComo(page, pessoa);
  await page.goto('/');
  await expect(novaTransacao(page)).toBeVisible();
  return cartao;
}

test('compra lançada no Início atualiza os números sem sair da tela', async ({ page }) => {
  const cartao = await entrarNoInicio(page);
  await expect(page.getByText('sem compras no cartão')).toBeVisible();

  await novaTransacao(page).click();
  const nova = page.getByRole('dialog');
  await nova.getByLabel('Produto').fill('LANCHE TESTE');
  await nova.getByLabel('Valor da compra').fill('12345');
  await nova.getByRole('combobox', { name: 'Cartão' }).click();
  await page.getByRole('option', { name: cartao.nome, exact: true }).click();
  await nova.getByRole('combobox', { name: 'Categoria' }).click();
  await page.getByRole('option', { name: 'E2E CATEGORIA' }).click();
  await nova.getByRole('button', { name: 'Cadastrar' }).click();

  await expect(page.getByText(/^Transação cadastrada na fatura de /)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText(/^1 parcela · /)).toBeVisible();
  await expect(page.getByText(/R\$\s123,45/).first()).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('tecla N repetida enquanto as listas carregam abre uma janela só', async ({ page }) => {
  await entrarNoInicio(page);
  let leituras = 0;
  await page.route('**/v1/filtros/categorias', async (rota) => {
    leituras += 1;
    await new Promise((pronto) => setTimeout(pronto, 500));
    await rota.continue();
  });
  await page.keyboard.press('n');
  await page.keyboard.press('n');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('dialog').getByLabel('Produto')).toHaveValue('');
  expect(leituras).toBe(1);
});

test('se as listas falham, o Início avisa, não abre a janela e deixa tentar de novo', async ({ page }) => {
  await entrarNoInicio(page);
  await page.route('**/v1/filtros/categorias', (rota) => rota.fulfill({ status: 500, body: '{}' }));
  await novaTransacao(page).click();
  await expect(page.getByText('Não foi possível carregar as categorias.')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.unroute('**/v1/filtros/categorias');
  await novaTransacao(page).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
