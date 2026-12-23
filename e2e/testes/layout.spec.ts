import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarNoInicio } from './apoio';

test('celular: 5 botões embaixo, telas do assunto no topo e o Mais com a administração', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrarNoInicio(page);
  const barra = page.getByRole('navigation', { name: 'Navegação' });
  await expect(barra.getByRole('link')).toHaveText(['Início', 'Finanças', 'Casa', 'Família', 'Mais']);
  await page.screenshot({ path: 'e2e/.saida/layout-celular-inicio.png' });

  await barra.getByRole('link', { name: 'Casa' }).click();
  // espera a tela pôr o ano e o mês na URL antes de sair dela
  await expect(page).toHaveURL(/\/energia\?ano=/);
  await barra.getByRole('link', { name: 'Família' }).click();
  await expect(page).toHaveURL(/\/agenda/);
  const telas = page.getByRole('navigation', { name: 'Telas de Família' });
  await telas.getByRole('link', { name: 'Passagens' }).click();
  await expect(page).toHaveURL(/\/passagens/);
  await barra.getByRole('link', { name: 'Início' }).click();
  await expect(barra.getByRole('link', { name: 'Família' })).toHaveAttribute('href', /\/passagens/);
  await barra.getByRole('link', { name: 'Família' }).click();
  await expect(page).toHaveURL(/\/passagens/);

  await barra.getByRole('link', { name: 'Mais' }).click();
  await expect(page.getByRole('link', { name: 'Saúde do Servidor' })).toBeVisible();
  await page.screenshot({ path: 'e2e/.saida/layout-celular-mais.png', fullPage: true });
});

test(
  'computador: menu por assunto, Administração recolhida e menu recolhível',
  { tag: '@computador' },
  async ({ page }, info) => {
    test.skip(info.project.name !== 'computador', 'só no computador');
    await entrarNoInicio(page);
    const menu = page.getByRole('navigation', { name: 'Menu principal' });
    await expect(menu.getByRole('link', { name: 'Saúde do Servidor' })).toBeHidden();
    await menu.getByRole('button', { name: 'Administração' }).click();
    await expect(menu.getByRole('link', { name: 'Saúde do Servidor' })).toBeVisible();
    await page.screenshot({ path: 'e2e/.saida/layout-computador-inicio.png' });

    await menu.getByRole('link', { name: 'Passagens' }).click();
    await expect(page).toHaveURL(/\/passagens/);
    // a busca rápida foi removida: nem botão, nem atalho Ctrl K
    await expect(page.getByRole('button', { name: /Buscar/ })).toHaveCount(0);
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Recolher o menu' }).click();
    await expect(page.getByRole('link', { name: 'Passagens' })).toHaveAttribute('aria-current', 'page');
    await page.screenshot({ path: 'e2e/.saida/layout-computador-recolhido.png' });
    await page.getByRole('button', { name: 'Abrir o menu' }).click();
    await expect(page.getByRole('button', { name: 'Recolher o menu' })).toBeVisible();
  },
);

const FUNDO_CLARO = 'rgb(242, 242, 247)';
const FUNDO_ESCURO = 'rgb(26, 27, 31)';

async function escolherTema(page: Page, tema: 'Claro' | 'Escuro' | 'Sistema') {
  await page.getByRole('button', { name: /^Conta de/ }).click();
  await page.getByRole('menuitemradio', { name: tema }).click();
}

test('tema: começa seguindo o sistema e o usuário escolhe claro ou escuro, guardado no aparelho', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await entrarNoInicio(page);
  const corpo = page.locator('body');
  await expect(corpo).toHaveCSS('background-color', FUNDO_CLARO);
  await page.getByRole('button', { name: /^Conta de/ }).click();
  await expect(page.getByRole('menuitemradio', { name: 'Sistema' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');

  await escolherTema(page, 'Escuro');
  await expect(corpo).toHaveCSS('background-color', FUNDO_ESCURO);
  // a barra do navegador (e do app instalado) segue a escolha, nas duas cores do index.html
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
  for (const meta of await page.locator('meta[name="theme-color"]').all())
    await expect(meta).toHaveAttribute('content', '#1a1b1f');
  await page.screenshot({ path: `e2e/.saida/tema-escuro-${test.info().project.name}.png` });
  await page.reload();
  await expect(corpo).toHaveCSS('background-color', FUNDO_ESCURO);
  await page.getByRole('button', { name: /^Conta de/ }).click();
  await expect(page.getByRole('menuitemradio', { name: 'Escuro' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');

  await escolherTema(page, 'Claro');
  await expect(corpo).toHaveCSS('background-color', FUNDO_CLARO);
  for (const meta of await page.locator('meta[name="theme-color"]').all())
    await expect(meta).toHaveAttribute('content', '#f2f2f7');
  // com "Claro", o sistema escuro não muda nada
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(corpo).toHaveCSS('background-color', FUNDO_CLARO);
  await page.screenshot({ path: `e2e/.saida/tema-claro-${test.info().project.name}.png` });
});

test('tema "Sistema" acompanha o aparelho quando ele troca de claro para escuro, só com o app no fundo', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await entrarNoInicio(page);
  const corpo = page.locator('body');
  await escolherTema(page, 'Escuro');
  await expect(corpo).toHaveCSS('background-color', FUNDO_ESCURO);
  await escolherTema(page, 'Sistema');
  await expect(corpo).toHaveCSS('background-color', FUNDO_CLARO);
  // com a tela à vista não recarrega (não perde um formulário no meio): espera o app ir para o fundo
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(500);
  await expect(corpo).toHaveCSS('background-color', FUNDO_CLARO);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(corpo).toHaveCSS('background-color', FUNDO_ESCURO);
});

test('tema escolhido numa aba chega na outra quando ela vai para o fundo, sem recarregar à vista', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await entrarNoInicio(page);
  const outra = await context.newPage();
  await outra.emulateMedia({ colorScheme: 'light' });
  await outra.goto('/');
  // a outra aba está à vista; uma marca na página mostra se ela recarregou
  await outra.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    (window as unknown as { marca: boolean }).marca = true;
  });
  const marca = () => outra.evaluate(() => (window as unknown as { marca?: boolean }).marca === true);
  const corpoDaOutra = outra.locator('body');
  await expect(corpoDaOutra).toHaveCSS('background-color', FUNDO_CLARO);

  // outra chave guardada não muda nada
  await page.evaluate(() => localStorage.setItem('casa.qualquer', '1'));
  await page.waitForTimeout(500);
  expect(await marca()).toBe(true);

  await page.bringToFront();
  await escolherTema(page, 'Escuro');
  await expect(page.locator('body')).toHaveCSS('background-color', FUNDO_ESCURO);
  await outra.waitForTimeout(500);
  expect(await marca()).toBe(true);
  await expect(corpoDaOutra).toHaveCSS('background-color', FUNDO_CLARO);

  await outra.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(corpoDaOutra).toHaveCSS('background-color', FUNDO_ESCURO);
});

test('celular: a aba da tela aberta fica inteira na faixa, sem rolar a página', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrar(page);
  await page.goto('/precos');
  const telas = page.getByRole('navigation', { name: 'Telas de Família' });
  const precos = telas.getByRole('link', { name: 'Preços' });
  await expect(precos).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await telas.getByRole('link', { name: 'Agenda' }).click();
  await expect(page).toHaveURL(/\/agenda/);
  await expect(telas.getByRole('link', { name: 'Agenda' })).toBeInViewport({ ratio: 1 });
  await precos.click();
  await expect(page).toHaveURL(/\/precos/);
  await expect(precos).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
