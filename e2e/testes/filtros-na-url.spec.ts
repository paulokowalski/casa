import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';

async function escolher(page: Page, campo: string, opcao: string) {
  await page.getByRole('combobox', { name: campo }).click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}

/** Finge que a pessoa saiu do app por alguns minutos e voltou (aba escondida, relógio adiantado, aba visível). */
async function sairEVoltar(page: Page, minutos: number) {
  await page.evaluate((min) => {
    let escondida = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => escondida });
    document.dispatchEvent(new Event('visibilitychange'));
    const agora = Date.now;
    Date.now = () => agora() + min * 60_000;
    escondida = false;
    document.dispatchEvent(new Event('visibilitychange'));
  }, minutos);
}

test('gestão de cartão abre no mês e na pessoa do endereço e guarda a busca nele', async ({ page }) => {
  await entrar(page);
  // compras do banco de teste (dados.sql do casa-api): E2E COMPRADOR, parcelas em fevereiro de 2031
  await page.goto('/gestao-cartao?ano=2031&mes=2&pessoa=E2E%20COMPRADOR');
  await expect(page.getByText('TV E2E').first()).toBeVisible();

  await page.goto('/gestao-cartao');
  await escolher(page, 'Ano', '2031');
  await escolher(page, 'Mês', 'FEVEREIRO');
  await escolher(page, 'Pessoa', 'E2E COMPRADOR');
  await expect(page).toHaveURL(/ano=2031&mes=2&pessoa=E2E\+COMPRADOR/);

  await page.reload();
  await expect(page.getByText('TV E2E').first()).toBeVisible();
});

test('gestão financeira guarda ano e mês no endereço e volta neles ao recarregar', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-financeira?ano=2031&mes=3');
  await expect(page.getByRole('combobox', { name: 'Mês' })).toHaveText('março');

  await escolher(page, 'Mês', 'maio');
  await expect(page).toHaveURL(/ano=2031&mes=5/);
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Mês' })).toHaveText('maio');
});

test('agenda lê de novo ao voltar para o app depois de alguns minutos, e não numa troca rápida', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');
  await expect(page.getByRole('grid')).toBeVisible();

  let leituras = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && /\/v1\/agenda(\?|$)/.test(r.url())) leituras++;
  });

  await sairEVoltar(page, 0.5);
  await page.waitForTimeout(500);
  expect(leituras).toBe(0);

  await sairEVoltar(page, 3);
  await expect.poll(() => leituras).toBe(1);
});
