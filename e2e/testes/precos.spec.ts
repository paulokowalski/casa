import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

test('cadastra produto, pausa, retoma e exclui', async ({ page }) => {
  await entrar(page);
  await page.goto('/precos');

  await page.getByRole('button', { name: 'Novo produto' }).first().click();
  const form = page.getByRole('dialog', { name: 'Novo produto' });
  const nome = `Produto E2E ${unico()}`;
  await form.getByLabel('Nome').fill(nome);
  await form.getByLabel('O que pesquisar').fill('console e2e');
  await form.getByLabel('Palavras obrigatórias').fill('console, 1 TB');
  await form.getByLabel('Palavras proibidas').fill('usado');

  const alvo = form.getByLabel('Preço-alvo (R$)');
  const minimo = form.getByLabel('Ignorar abaixo de (R$)');
  const cadastrar = form.getByRole('button', { name: 'Cadastrar produto' });
  await alvo.fill('3.999,90');
  await minimo.fill('4.000');
  await expect(form.getByText('Precisa ser menor que o alvo')).toBeVisible();
  await expect(cadastrar).toBeDisabled();
  await minimo.fill('1.000');
  await cadastrar.click();
  await expect(form).toBeHidden();

  const titulo = page.getByRole('heading', { name: nome, exact: true });
  await expect(titulo).toBeVisible();
  const filtros = titulo.locator('xpath=ancestor::*[.//dl][1]//dl');
  await expect(filtros.locator('dt:text-is("Precisa ter") + dd')).toHaveText('console, 1tb');
  await expect(filtros.locator('dt:text-is("Ignora abaixo de") + dd')).toHaveText(/^R\$\s1\.000$/);

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Pausar monitoramento' }).click();
  await expect(page.getByRole('heading', { name: 'Produtos pausados' })).toBeVisible();
  await expect(titulo).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Retomar monitoramento' }).click();
  await expect(titulo).toBeVisible();

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  const confirmar = page.getByRole('dialog', { name: 'Excluir produto' });
  await confirmar.getByRole('button', { name: 'Excluir' }).click();
  await expect(confirmar).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toHaveCount(0);
});
