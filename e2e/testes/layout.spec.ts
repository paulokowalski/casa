import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

test('celular: 5 botões embaixo, telas do assunto no topo e o Mais com a administração', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrar(page);
  const barra = page.getByRole('navigation', { name: 'Navegação' });
  await expect(barra.getByRole('link')).toHaveText(['Início', 'Finanças', 'Casa', 'Família', 'Mais']);
  await page.screenshot({ path: 'e2e/.saida/layout-celular-inicio.png' });

  await barra.getByRole('link', { name: 'Casa' }).click();
  await expect(page).toHaveURL(/\/energia$/);
  await barra.getByRole('link', { name: 'Família' }).click();
  await expect(page).toHaveURL(/\/crescimento/);
  const telas = page.getByRole('navigation', { name: 'Telas de Família' });
  await telas.getByRole('link', { name: 'Passagens' }).click();
  await expect(page).toHaveURL(/\/passagens/);
  await barra.getByRole('link', { name: 'Início' }).click();
  await barra.getByRole('link', { name: 'Família' }).click();
  await expect(page).toHaveURL(/\/passagens/);

  await barra.getByRole('link', { name: 'Mais' }).click();
  await expect(page.getByRole('link', { name: 'Saúde do Servidor' })).toBeVisible();
  await page.screenshot({ path: 'e2e/.saida/layout-celular-mais.png', fullPage: true });
});

test('computador: menu por assunto, Administração recolhida, busca com Ctrl K e menu recolhível', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'computador', 'só no computador');
  await entrar(page);
  const menu = page.getByRole('navigation', { name: 'Menu principal' });
  await expect(menu.getByRole('link', { name: 'Saúde do Servidor' })).toBeHidden();
  await menu.getByRole('button', { name: 'Administração' }).click();
  await expect(menu.getByRole('link', { name: 'Saúde do Servidor' })).toBeVisible();
  await page.screenshot({ path: 'e2e/.saida/layout-computador-inicio.png' });

  await page.keyboard.press('Control+k');
  const busca = page.getByRole('dialog', { name: 'Ir para uma tela' });
  await busca.getByLabel('Buscar tela').fill('passa');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/passagens/);

  await menu.getByRole('button', { name: 'Recolher o menu' }).click();
  await expect(page.getByRole('link', { name: 'Passagens' })).toHaveAttribute('aria-current', 'page');
  await page.screenshot({ path: 'e2e/.saida/layout-computador-recolhido.png' });
  await page.getByRole('button', { name: 'Abrir o menu' }).click();
  await expect(page.getByRole('button', { name: 'Recolher o menu' })).toBeVisible();
});
