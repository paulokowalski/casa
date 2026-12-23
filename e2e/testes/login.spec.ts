import { expect, test } from '@playwright/test';
import { ADMIN, entrarPelaTela } from './apoio';

test('sem login, qualquer tela leva para o login', async ({ page }) => {
  await page.goto('/crescimento');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});

test('sem login, a tela do ar-condicionado leva para o login', async ({ page }) => {
  await page.goto('/ar-condicionado');
  await expect(page).toHaveURL(/\/login/);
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
  await entrarPelaTela(page);
  await expect(page).toHaveURL(/\/$/);
});

test('o e-mail fica lembrado no aparelho e o cursor já vai para a senha', async ({ page }) => {
  await entrarPelaTela(page);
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

// No iPhone, campo com fonte menor que 16px dá zoom ao focar; no PWA o zoom ficava preso e a tela cortada após o login
test('celular: campos do login com 16px (sem zoom ao focar) e tela inicial sem rolagem para o lado', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await page.goto('/login');
  for (const campo of ['E-mail', 'Senha']) {
    const fonte = await page.getByLabel(campo, { exact: true }).evaluate((el) => getComputedStyle(el).fontSize);
    expect(fonte).toBe('16px');
  }
  await entrarPelaTela(page);
  const [conteudo, tela] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(conteudo).toBeLessThanOrEqual(tela);
});

test('computador: campos do login continuam com a fonte do tema', { tag: '@computador' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'só no computador');
  await page.goto('/login');
  const fonte = await page.getByLabel('E-mail', { exact: true }).evaluate((el) => getComputedStyle(el).fontSize);
  expect(fonte).toBe('14px');
});
