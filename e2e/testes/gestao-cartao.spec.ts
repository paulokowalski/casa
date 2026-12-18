import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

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

test('mostra todas as parcelas de uma compra parcelada no cartão', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-cartao');

  // compra fictícia TV E2E: R$ 300 em 3 parcelas, comprada em 15/01/2031
  await escolher(page, 'Ano', '2031');
  await escolher(page, 'Mês', 'FEVEREIRO');
  await escolher(page, 'Pessoa', 'E2E COMPRADOR');

  await page
    .getByRole('button', { name: /^tv e2e$/i })
    .first()
    .click();
  const extrato = page.getByRole('dialog', { name: /tv e2e/i });
  await expect(extrato.getByText(/3× de R\$\s100,00/)).toBeVisible();
  await expect(extrato.getByText('3 a cobrar', { exact: true })).toBeVisible();
  await expect(extrato.getByText('3/3', { exact: true })).toBeVisible();
  await expect(extrato.getByText('cai em 15/04/2031', { exact: true })).toBeVisible();

  await extrato.getByRole('button', { name: 'A cobrar' }).click();
  await expect(extrato.getByText(/^cai em /)).toHaveCount(3);
  await extrato.getByRole('button', { name: 'Fechar' }).click();
  await expect(extrato).toBeHidden();
});

test('orçamento do cartão: base do cadastro, valor próprio do mês e volta ao cadastro', async ({ page }, info) => {
  // um projeto só: os dois gravariam o orçamento da mesma pessoa do banco de teste
  test.skip(info.project.name !== 'computador', 'só no computador');
  await entrar(page);

  // base no cadastro da pessoa
  await page.goto('/pessoa');
  await page.getByRole('button', { name: 'Editar E2E COMPRADOR' }).click();
  const modal = page.getByRole('dialog', { name: 'Editar pessoa' });
  await modal.getByLabel('Orçamento mensal do cartão').fill('500000');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Pessoa atualizada.')).toBeVisible();

  const orcamento = page.getByLabel('Orçamento mensal', { exact: true });
  const consultar = async (mes: string) => {
    await escolher(page, 'Ano', '2031');
    await escolher(page, 'Mês', mes);
    await escolher(page, 'Pessoa', 'E2E COMPRADOR');
    await expect(page.getByText('TV E2E').first()).toBeVisible();
  };

  await page.goto('/gestao-cartao');
  await consultar('FEVEREIRO');
  await expect(orcamento).toHaveValue('5.000,00');
  await expect(page.getByText('Do cadastro', { exact: true })).toBeVisible();

  // valor próprio de fevereiro, que passa a valer para março
  await orcamento.fill('300000');
  await orcamento.press('Enter');
  await expect(page.getByText('Orçamento do mês salvo.')).toBeVisible();
  await expect(page.getByText('Do cadastro', { exact: true })).toHaveCount(0);

  await consultar('MARCO');
  await expect(orcamento).toHaveValue('3.000,00');
  await expect(page.getByText('Mesmo do mês anterior', { exact: true })).toBeVisible();

  // apagar em fevereiro volta ao cadastro
  await consultar('FEVEREIRO');
  await orcamento.fill('');
  await orcamento.press('Enter');
  await expect(page.getByText('Orçamento do mês removido: voltou a valer o do cadastro.')).toBeVisible();
  await expect(orcamento).toHaveValue('5.000,00');
  await expect(page.getByText('Do cadastro', { exact: true })).toBeVisible();
});

test('cadastra uma compra parcelada, edita e cancela as parcelas restantes', async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'as ações da linha no celular ficam num menu');
  await entrar(page);
  await page.goto('/gestao-cartao');
  const produto = `GELADEIRA E2E ${unico()}`.toUpperCase();

  await page.getByRole('button', { name: 'Nova transação' }).click();
  const nova = page.getByRole('dialog');
  await nova.getByLabel('Produto').fill(produto);
  await nova.getByLabel('Valor da compra').fill('40000');
  await nova.getByLabel('Data da compra').fill('2031-03-10');
  await nova.getByRole('combobox', { name: 'Parcelas' }).click();
  await page.getByRole('option', { name: '4x de R$ 100,00' }).click();
  await nova.getByRole('combobox', { name: 'Tipo de lançamento (cartão)' }).click();
  await page.getByRole('option', { name: 'E2E CARTAO' }).click();
  await nova.getByRole('combobox', { name: 'Categoria' }).click();
  await page.getByRole('option', { name: 'E2E CATEGORIA' }).click();
  await nova.getByRole('combobox', { name: 'Pessoa(s)' }).click();
  const comprador = page.getByRole('option', { name: 'E2E COMPRADOR' });
  for (const marcada of await page.getByRole('option', { selected: true }).all()) await marcada.click();
  await comprador.click();
  await page.keyboard.press('Escape');
  await nova.getByRole('button', { name: 'Cadastrar' }).click();
  await expect(page.getByText('Transação cadastrada.')).toBeVisible();

  await escolher(page, 'Ano', '2031');
  await escolher(page, 'Mês', 'ABRIL');
  await escolher(page, 'Pessoa', 'E2E COMPRADOR');
  const nome = new RegExp(produto, 'i');
  await expect(page.getByRole('button', { name: nome }).first()).toBeVisible();

  await page.getByRole('button', { name: new RegExp(`^Editar ${produto}$`, 'i') }).click();
  const edicao = page.getByRole('dialog');
  await expect(edicao.getByLabel('Produto')).toHaveValue(new RegExp(produto, 'i'));
  await expect(edicao.getByLabel('Valor da compra')).toHaveValue('400,00');
  await expect(edicao.getByLabel('Data da compra')).toHaveValue('2031-03-10');
  await edicao.getByRole('button', { name: 'Fechar', exact: true }).last().click();

  await page.getByRole('button', { name: new RegExp(`^Cancelar parcelas de ${produto}$`, 'i') }).click();
  const cancelamento = page.getByRole('dialog');
  await cancelamento.getByRole('button', { name: 'Cancelar 3 parcelas' }).click();
  await expect(page.getByText('Cancelamento registrado: 3 parcelas removidas.')).toBeVisible();
  await expect(page.getByText('Cancelada 1/4').first()).toBeVisible();
});
