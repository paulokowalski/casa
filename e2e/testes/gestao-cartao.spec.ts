import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

/** Escolhe uma opção num filtro (Select do MUI) pelo rótulo do campo. */
async function escolher(page: import('@playwright/test').Page, campo: string, opcao: string) {
  await page.getByRole('combobox', { name: campo }).click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}

test('exporta o PDF da Gestão de Cartão (gerado no navegador)', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-cartao');

  const exportar = page.getByRole('button', { name: 'Exportar PDF' });
  await expect(exportar).toBeDisabled();

  // compras do banco de teste (dados.sql do casa-api): E2E COMPRADOR, parcelas em fevereiro de 2031
  await escolher(page, 'Ano', '2031');
  await escolher(page, 'Mês', 'FEVEREIRO');
  await escolher(page, 'Pessoa', 'E2E COMPRADOR');
  // exact: o topo também tem a busca rápida ("Buscar… Ctrl K")
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();

  await expect(page.getByText('TV E2E').first()).toBeVisible();
  await expect(exportar).toBeEnabled();

  const [download] = await Promise.all([page.waitForEvent('download'), exportar.click()]);
  expect(download.suggestedFilename()).toMatch(/^gastos-cartao-2031-02-.+\.pdf$/);

  const caminho = await download.path();
  const pdf = await readFile(caminho);
  expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(pdf.length).toBeGreaterThan(5_000);
  await expect(page.getByText('Não foi possível gerar o PDF.')).toHaveCount(0);
});
