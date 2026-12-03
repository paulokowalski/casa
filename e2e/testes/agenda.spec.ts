import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

test('marca um período de férias de uma vez e ele aparece em todos os dias', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');

  const titulo = `Férias E2E ${unico()}`;
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill(titulo);
  await dialogo.getByLabel('Vários dias (férias, viagem...)').check();
  await dialogo.getByLabel('Primeiro dia').fill('2030-07-01');
  await dialogo.getByLabel('Último dia').fill('2030-07-12');
  await expect(dialogo.getByText('12 dias')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();

  const calendario = page.getByRole('grid', { name: 'Calendário de julho de 2030' });
  for (const dia of ['1 de julho', '6 de julho', '12 de julho'])
    await expect(calendario.getByRole('gridcell', { name: new RegExp(`, ${dia}: .*${titulo}`) })).toBeVisible();
  await expect(calendario.getByRole('gridcell', { name: new RegExp(`, 13 de julho: .*${titulo}`) })).toHaveCount(0);

  await calendario.getByRole('gridcell', { name: new RegExp(`, 6 de julho: .*${titulo}`) }).click();
  await expect(page.getByText('01/07 a 12/07 (12 dias)', { exact: false })).toBeVisible();

  await page.getByRole('button', { name: `Excluir ${titulo}` }).click();
  await page.getByRole('dialog', { name: 'Excluir compromisso' }).getByRole('button', { name: 'Excluir' }).click();
  await expect(calendario.getByRole('gridcell', { name: new RegExp(titulo) })).toHaveCount(0);
});
