import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

const TELAS: [string, string][] = [
  ['/gestao-cartao', 'Nova transação'],
  ['/gestao-financeira', 'Nova conta'],
  ['/cartoes', 'Novo cartão'],
  ['/agenda', 'Marcar'],
  ['/precos', 'Novo produto'],
  ['/passagens', 'Nova rota'],
  ['/carros', 'Novo carro'],
  ['/pessoa', 'Nova pessoa'],
];

test(
  'no computador, o botão principal fica no topo da tela e nenhum flutua',
  { tag: '@computador' },
  async ({ page }, info) => {
    test.skip(info.project.name !== 'computador', 'só no computador');
    await entrar(page);
    for (const [rota, rotulo] of TELAS) {
      await page.goto(rota);
      const cabecalho = page.getByRole('main').locator('header');
      await expect(cabecalho.getByRole('button', { name: rotulo, exact: true }), rota).toBeVisible();
      await expect(page.locator('.MuiFab-root:visible'), rota).toHaveCount(0);
    }
  },
);

test('no celular, o botão principal continua flutuando e não se repete no topo', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrar(page);
  for (const [rota, rotulo] of TELAS) {
    await page.goto(rota);
    await expect(page.locator('.MuiFab-root:visible'), rota).toHaveAccessibleName(rotulo);
    const cabecalho = page.getByRole('main').locator('header');
    await expect(cabecalho.getByRole('button', { name: rotulo, exact: true }), rota).toHaveCount(0);
  }
});

test('o Início não tem botão de nova transação nem responde ao atalho N', async ({ page }) => {
  await entrar(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Atualizar', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nova transação', exact: true })).toHaveCount(0);
  const leituras: string[] = [];
  page.on('request', (pedido) => {
    if (pedido.url().includes('/v1/filtros/')) leituras.push(pedido.url());
  });
  await page.keyboard.press('n');
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(leituras).toEqual([]);
});

test(
  'o atalho N abre uma janela só e não atrapalha quem está escrevendo',
  { tag: '@computador' },
  async ({ page }, info) => {
    test.skip(info.project.name !== 'computador', 'só no computador');
    await entrar(page);
    await page.goto('/gestao-cartao');
    await expect(page.getByRole('button', { name: 'Nova transação' })).toBeVisible();
    await page.keyboard.press('n');
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await page.getByLabel('Produto').pressSequentially('nn');
    await expect(page.getByLabel('Produto')).toHaveValue(/^nn$/i);
    await expect(page.getByRole('dialog')).toHaveCount(1);
  },
);

test(
  'em janela estreita, o topo quebra a linha sem rolar para o lado',
  { tag: '@computador' },
  async ({ page }, info) => {
    test.skip(info.project.name !== 'computador', 'só no computador');
    await page.setViewportSize({ width: 600, height: 860 });
    await entrar(page);
    for (const [rota, rotulo] of [
      ['/precos', 'Novo produto'],
      ['/passagens', 'Nova rota'],
    ]) {
      await page.goto(rota);
      await expect(page.getByRole('button', { name: rotulo, exact: true }).first()).toBeVisible();
      const sobra = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(sobra, rota).toBeLessThanOrEqual(0);
    }
  },
);

test('no computador, nada cobre o excluir das compras', { tag: '@computador' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'só no computador');
  await page.setViewportSize({ width: 1366, height: 600 });
  await entrar(page);
  await page.goto('/gestao-cartao?ano=2031&mes=2&pessoa=E2E%20COMPRADOR');
  const excluir = page.getByRole('button', { name: /^Excluir / });
  await expect(excluir.first()).toBeVisible();
  const cobertos = await excluir.evaluateAll((botoes) => {
    const alturas = Array.from({ length: Math.ceil(window.innerHeight / 20) }, (_, i) => i * 20);
    return botoes.filter((botao) =>
      alturas.some((altura) => {
        window.scrollTo(0, window.scrollY + botao.getBoundingClientRect().top - altura);
        const { left, top, width, height } = botao.getBoundingClientRect();
        const noPonto = document.elementFromPoint(left + width / 2, top + height / 2);
        return noPonto?.closest('.MuiFab-root') != null;
      }),
    ).length;
  });
  expect(cobertos).toBe(0);
});
