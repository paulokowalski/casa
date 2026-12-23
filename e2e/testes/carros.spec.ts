import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

const codigoFipeUnico = () =>
  `${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}-${Math.floor(Math.random() * 10)}`;

test('pesquisa o carro na FIPE, cadastra com a ficha técnica, altera e exclui', async ({ page }) => {
  await entrar(page);
  await page.goto('/carros');

  await page.getByRole('button', { name: 'Novo carro' }).first().click();
  const form = page.getByRole('dialog', { name: 'Novo carro' });

  await form.getByRole('combobox', { name: 'Marca', exact: true }).click();
  await page.getByRole('option', { name: 'MARCA FIPE E2E' }).click();
  await form.getByRole('combobox', { name: 'Modelo', exact: true }).click();
  await page.getByRole('option', { name: 'MODELO FIPE E2E 1.0' }).click();
  await form.getByRole('combobox', { name: 'Ano-modelo', exact: true }).click();
  await page.getByRole('option', { name: '2019 Gasolina' }).click();
  const dadosFipe = form.getByLabel('Dados da tabela FIPE');
  await expect(dadosFipe).toContainText('990001-1');
  await expect(dadosFipe).toContainText('MODELO FIPE E2E 1.0');
  await expect(dadosFipe).toContainText(/R\$\s47\.500,00 \(11\/2026\)/);

  const codigo = codigoFipeUnico();
  await form.getByRole('button', { name: 'Pesquisar outro carro' }).click();
  await form.getByRole('button', { name: 'Por código FIPE' }).click();
  await form.getByLabel('Código FIPE').fill(codigo);
  await form.getByRole('button', { name: 'Buscar anos' }).click();
  await form.getByRole('combobox', { name: 'Ano-modelo', exact: true }).click();
  await page.getByRole('option', { name: '2020 Gasolina' }).click();
  await expect(dadosFipe).toContainText(codigo);
  await expect(dadosFipe).toContainText('2020');

  const nome = `Carro E2E ${unico()}`;
  const cadastrar = form.getByRole('button', { name: 'Cadastrar carro' });
  await form.getByLabel('Nome do carro').fill(nome);
  await form.getByLabel('Placa').fill('abc1d2');
  await expect(form.getByText('Ex.: ABC1D23 ou ABC-1234')).toBeVisible();
  await expect(cadastrar).toBeDisabled();
  await form.getByLabel('Placa').fill('abc-1d23');
  await form.getByLabel('Potência (cv)').fill('116');
  await form.getByLabel('Quilometragem').fill('45000');
  await form.getByLabel('Consumo cidade (km/l)').fill('10,4');
  await form.getByLabel('Consumo estrada (km/l)').fill('1,1');
  await cadastrar.click();
  await expect(form).toBeHidden();

  const titulo = page.getByRole('heading', { name: nome, exact: true });
  await expect(titulo).toBeVisible();
  const cartao = titulo.locator('xpath=ancestor::*[.//*[@aria-label="Ficha técnica"]][1]');
  await expect(cartao.getByLabel('Ficha técnica')).toContainText('ABC1D23');
  await expect(cartao.getByLabel('Ficha técnica')).toContainText('116 cv');
  await expect(cartao.getByLabel('Ficha técnica')).toContainText('10,4 cidade');
  await expect(cartao.getByLabel('Ficha técnica')).toContainText('1,1 estrada');
  await expect(cartao).toContainText(/R\$\s48\.900/);
  await expect(page.getByRole('region', { name: `Quilometragem de ${nome}` })).toContainText('45.000 km');

  await page.getByRole('button', { name: `Ações de ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  const editar = page.getByRole('dialog', { name: 'Editar carro' });
  await expect(editar.getByLabel('Dados da tabela FIPE')).toContainText(codigo);
  await expect(editar.getByLabel('Quilometragem')).toHaveCount(0);
  await editar.getByLabel('Cor').fill('Azul');
  await editar.getByRole('button', { name: 'Salvar' }).click();
  await expect(editar).toBeHidden();
  await expect(cartao.getByLabel('Ficha técnica')).toContainText('Azul');
  await expect(page.getByRole('region', { name: `Quilometragem de ${nome}` })).toContainText('45.000 km');

  const confirmarExclusao = page.getByRole('dialog', { name: 'Excluir carro' });
  await expect(async () => {
    await page.getByRole('button', { name: `Ações de ${nome}` }).click();
    await page.getByRole('menuitem', { name: 'Excluir' }).click();
    await expect(confirmarExclusao).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await expect(confirmarExclusao).toContainText('Os cuidados e a quilometragem dele são apagados');
  await confirmarExclusao.getByRole('button', { name: 'Excluir' }).click();
  await expect(titulo).toBeHidden();
});

test('o formulário de carro volta limpo a cada abertura e pede as marcas da FIPE uma vez só', async ({ page }) => {
  await entrar(page);
  const pedidosDeMarcas: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' && new URL(r.url()).pathname.endsWith('/v1/veiculos/fipe/marcas'))
      pedidosDeMarcas.push(r.url());
  });
  await page.goto('/carros');

  await page.getByRole('button', { name: 'Novo carro' }).first().click();
  const form = page.getByRole('dialog', { name: 'Novo carro' });
  await form.getByRole('combobox', { name: 'Marca', exact: true }).click();
  await page.getByRole('option', { name: 'MARCA FIPE E2E' }).click();
  await form.getByLabel('Nome do carro').fill('Rascunho que não fica');
  await form.getByLabel('Cor').fill('Vermelho');
  await form.getByRole('button', { name: 'Por código FIPE' }).click();
  await form.getByLabel('Código FIPE').fill('123456-7');
  await form.getByRole('button', { name: 'Cancelar' }).click();
  await expect(form).toBeHidden();

  await page.getByRole('button', { name: 'Novo carro' }).first().click();
  await expect(form.getByLabel('Nome do carro')).toHaveValue('');
  await expect(form.getByLabel('Cor')).toHaveValue('');
  await expect(form.getByLabel('Código FIPE')).toHaveCount(0);
  await expect(form.getByRole('combobox', { name: 'Marca', exact: true })).toHaveValue('');
  await expect(form.getByRole('combobox', { name: 'Modelo', exact: true })).toBeDisabled();
  await form.getByRole('combobox', { name: 'Marca', exact: true }).click();
  await expect(page.getByRole('option', { name: 'MARCA FIPE E2E' })).toBeVisible();
  expect(pedidosDeMarcas).toHaveLength(1);
});
