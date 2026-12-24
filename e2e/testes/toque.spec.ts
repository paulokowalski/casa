import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';

const ALVO = 44;

const TELAS: [string, string][] = [
  ['Início', '/'],
  ['Cartão', '/gestao-cartao?ano=2031&mes=2&pessoa=E2E%20COMPRADOR'],
  ['Finanças', '/gestao-financeira?ano=2031&mes=4'],
  ['Cartões', '/cartoes'],
  ['Preços', '/precos'],
  ['Energia', '/energia?ano=2026&mes=1'],
  ['Servidor', '/servidor'],
  ['Agenda', '/agenda'],
];

const alvosPequenos = (page: Page) =>
  page.evaluate((minimo) => {
    const alvos = document.querySelectorAll('button, [role="button"], [role="tab"], [role="combobox"], nav a');
    const areaEstendida = (alvo: Element) => {
      const area = getComputedStyle(alvo, '::after');
      return area.position === 'absolute' && area.pointerEvents !== 'none' ? parseFloat(area.height) || 0 : 0;
    };
    return [...alvos]
      .filter((alvo) => alvo.checkVisibility() && !alvo.closest('.recharts-wrapper'))
      .map((alvo) => ({
        nome: alvo.getAttribute('aria-label') ?? alvo.textContent?.trim().slice(0, 40) ?? '',
        altura: Math.max(
          (alvo.closest('.MuiInputBase-root') ?? alvo).getBoundingClientRect().height,
          areaEstendida(alvo),
        ),
      }))
      .filter(({ altura }) => altura > 0 && altura < minimo - 0.5)
      .map(({ nome, altura }) => `${nome}: ${altura.toFixed(1)}px`);
  }, ALVO);

for (const [nome, rota] of TELAS)
  test(`no celular, tudo o que se toca em ${nome} tem pelo menos 44 px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'celular', 'só no celular');
    await entrar(page);
    await page.goto(rota);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect(await alvosPequenos(page)).toEqual([]);
  });

test('no celular, editar e excluir de um cartão não ficam colados', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrar(page);
  await page.goto('/cartoes');
  const editar = (await page.getByRole('button', { name: 'Editar E2E CARTAO', exact: true }).boundingBox())!;
  const excluir = (await page.getByRole('button', { name: 'Excluir E2E CARTAO', exact: true }).boundingBox())!;
  expect(excluir.x - (editar.x + editar.width)).toBeGreaterThanOrEqual(8);
});

test('no computador, os botões continuam do tamanho de antes', { tag: '@computador' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'só no computador');
  await entrar(page);
  await page.goto('/gestao-cartao');
  expect((await page.getByRole('button', { name: 'Exportar PDF' }).boundingBox())!.height).toBe(40);
});
