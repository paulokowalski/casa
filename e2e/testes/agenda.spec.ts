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

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await page.getByRole('button', { name: `Excluir ${titulo}` }).click();
  await expect(calendario.getByRole('gridcell', { name: new RegExp(titulo) })).toHaveCount(0);
  expect((await apagou).ok()).toBe(true);
});

test('excluir na agenda dá para desfazer, e sem desfazer o compromisso some de verdade', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');

  const titulo = `Desfazer E2E ${unico()}`;
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill(titulo);
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();
  const linha = page.getByRole('button', { name: `Excluir ${titulo}` });

  await linha.click();
  await expect(linha).toBeHidden();
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await expect(linha).toBeVisible();

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await linha.click();
  await expect(linha).toBeHidden();
  expect((await apagou).ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Marcar' })).toBeVisible();
  await expect(page.getByRole('button', { name: `Excluir ${titulo}` })).toHaveCount(0);
});

test('o desfazer some junto com a exclusão, mesmo com o mouse em cima do aviso', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');

  const titulo = `Segura E2E ${unico()}`;
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill(titulo);
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();
  const linha = page.getByRole('button', { name: `Excluir ${titulo}` });

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await linha.click();
  const desfazer = page.getByRole('button', { name: 'Desfazer', exact: true });
  await desfazer.hover();
  expect((await apagou).ok()).toBe(true);
  await expect(desfazer).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Marcar' })).toBeVisible();
  await expect(page.getByRole('button', { name: `Excluir ${titulo}` })).toHaveCount(0);
});

test('erro ao excluir um compromisso não encurta o desfazer do seguinte', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');

  const marcar = async (titulo: string) => {
    await page.getByRole('button', { name: 'Marcar' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
    await dialogo.getByLabel('O que é').fill(titulo);
    await dialogo.getByRole('button', { name: 'Marcar' }).click();
    await expect(dialogo).toBeHidden();
  };
  const primeiro = `Primeiro E2E ${unico()}`;
  const segundo = `Seguinte E2E ${unico()}`;
  await marcar(primeiro);
  await marcar(segundo);

  // toda exclusão dá erro: a do primeiro vai para a API quando o aviso do segundo toma o lugar dele
  await page.route('**/compromissos/**', (rota) =>
    rota.request().method() === 'DELETE'
      ? rota.fulfill({ status: 500, json: { mensagem: 'Erro simulado no teste' } })
      : rota.continue(),
  );
  const excluirPrimeiro = page.getByRole('button', { name: `Excluir ${primeiro}` });
  const excluirSegundo = page.getByRole('button', { name: `Excluir ${segundo}` });
  await excluirPrimeiro.click();
  await expect(excluirPrimeiro).toBeHidden();
  await excluirSegundo.click();

  // o primeiro volta, mas o aviso do segundo continua com o desfazer, e o erro espera a vez
  await expect(excluirPrimeiro).toBeVisible();
  const desfazer = page.getByRole('button', { name: 'Desfazer', exact: true });
  await expect(desfazer).toBeVisible();
  await expect(page.getByText('Erro simulado no teste')).toHaveCount(0);

  await desfazer.click();
  await expect(excluirSegundo).toBeVisible();
  await expect(page.getByText('Erro simulado no teste')).toBeVisible();
});
