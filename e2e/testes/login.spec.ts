import { expect, test } from '@playwright/test';
import { ADMIN, entrar } from './apoio';

test('sem login, qualquer tela leva para o login', async ({ page }) => {
  await page.goto('/crescimento');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});

test('senha errada mostra erro e continua no login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(ADMIN.email);
  await page.getByLabel('Senha', { exact: true }).fill('senha-errada');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('admin entra e chega na tela inicial', async ({ page }) => {
  await entrar(page);
  await expect(page).toHaveURL(/\/$/);
});

test('o e-mail fica lembrado no aparelho e o cursor já vai para a senha', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => window.localStorage.removeItem('casa.sessao'));
  await page.goto('/login');
  await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue(ADMIN.email);
  await expect(page.getByLabel('Senha', { exact: true })).toBeFocused();
});

test('desmarcar "Lembrar meu e-mail" esquece o e-mail na próxima vez', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(ADMIN.email);
  await page.getByLabel('Senha', { exact: true }).fill(ADMIN.senha);
  await page.getByRole('checkbox', { name: 'Lembrar meu e-mail neste aparelho' }).uncheck();
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.evaluate(() => window.localStorage.removeItem('casa.sessao'));
  await page.goto('/login');
  await expect(page.getByLabel('E-mail', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('E-mail', { exact: true })).toBeFocused();
});
