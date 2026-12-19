import { expect, test, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

/** Cadastra pela API um financiamento de 12 parcelas de R$ 100 que começou há dois meses. */
async function cadastrarFinanciamento(page: Page, descricao: string) {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  const hoje = new Date();
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1);
  const competencia = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}`;
  const resposta = await page.request.post('/casa-api/v1/contas', {
    headers: { Authorization: `Bearer ${sessao.token}` },
    data: {
      pessoaId: sessao.usuario.id,
      categoriaId: null,
      descricao,
      tipo: 'PARCELADA',
      valor: 100,
      diaVencimento: 10,
      competenciaInicio: competencia,
      parcelaInicial: 1,
      totalParcelas: 12,
      valorVariavel: false,
      debitoAutomatico: false,
    },
  });
  expect(resposta.status()).toBe(201);
}

test('antecipa parcelas, mostra o extrato do financiamento e desfaz a antecipação', async ({ page }) => {
  await entrar(page);
  const descricao = `Financiamento E2E ${unico()}`;
  await cadastrarFinanciamento(page, descricao);
  await page.goto('/gestao-financeira');

  const card = page.getByRole('button', { name: `Ver todas as parcelas de ${descricao}` });
  await expect(card).toBeVisible();

  await card.getByRole('button', { name: 'Antecipar parcelas' }).click();
  const antecipar = page.getByRole('dialog', { name: `Antecipar parcelas · ${descricao}` });
  await antecipar.getByLabel('Quantas das últimas parcelas você pagou').fill('2');
  await antecipar.getByRole('button', { name: 'Dar baixa' }).click();
  await expect(antecipar).toBeHidden();
  await expect(card).toContainText('2 antecipadas');

  await card.getByText(descricao, { exact: true }).click();
  const extrato = page.getByRole('dialog', { name: descricao });
  await expect(extrato.getByText('12 parcelas', { exact: true }).first()).toBeVisible();
  await expect(extrato.getByText('Antecipada', { exact: true })).toHaveCount(2);
  await expect(extrato.getByText('11/12', { exact: true })).toBeVisible();
  await expect(extrato.getByText(/pelo contrato, terminaria em/)).toBeVisible();

  await extrato.getByRole('button', { name: 'Antecipadas' }).click();
  await expect(extrato.getByText('Antecipada', { exact: true })).toHaveCount(2);
  await expect(extrato.getByText('A vencer', { exact: true })).toHaveCount(0);
  await extrato.getByRole('button', { name: 'Fechar' }).click();
  await expect(extrato).toBeHidden();

  await card.getByRole('button', { name: 'Desfazer antecipação' }).click();
  const desfazer = page.getByRole('dialog', { name: 'Desfazer antecipação' });
  await desfazer.getByRole('button', { name: 'Desfazer' }).click();
  await expect(desfazer).toBeHidden();
  await expect(card).not.toContainText('antecipada');
});

test('o formulário de conta abre com os dados da conta editada e volta limpo na conta nova', async ({ page }) => {
  await entrar(page);
  const descricao = `Financiamento E2E ${unico()}`;
  await cadastrarFinanciamento(page, descricao);
  await page.goto('/gestao-financeira');

  await page.getByRole('button', { name: `Editar ${descricao}`, exact: true }).click();
  const editar = page.getByRole('dialog', { name: 'Editar conta' });
  await expect(editar.getByLabel('Descrição')).toHaveValue(descricao);
  await expect(editar.getByLabel('Valor da parcela')).toHaveValue('100,00');
  await expect(editar.getByLabel('Total de parcelas')).toHaveValue('12');
  await editar.getByLabel('Descrição').fill('Rascunho que não fica');
  await editar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(editar).toBeHidden();

  await page.getByRole('button', { name: 'Nova conta', exact: true }).click();
  const nova = page.getByRole('dialog', { name: 'Nova conta' });
  await expect(nova.getByLabel('Descrição')).toHaveValue('');
  await expect(nova.getByRole('textbox', { name: /^Valor/ })).toHaveValue('');
  await expect(nova.getByLabel('Dia do vencimento')).toHaveValue('10');
  await nova.getByLabel('Descrição').fill('Outro rascunho');
  await nova.getByRole('button', { name: 'Cancelar' }).click();
  await expect(nova).toBeHidden();

  await page.getByRole('button', { name: 'Nova conta', exact: true }).click();
  await expect(nova.getByLabel('Descrição')).toHaveValue('');

  await nova.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: `Editar ${descricao}`, exact: true }).click();
  await expect(editar.getByLabel('Descrição')).toHaveValue(descricao);
});

test('conta parcelada nova mostra o resumo das parcelas e grava o que foi escolhido', async ({ page }) => {
  await entrar(page);
  const descricao = `Parcelada E2E ${unico()}`;
  await page.goto('/gestao-financeira');

  await page.getByRole('button', { name: 'Nova conta', exact: true }).click();
  const nova = page.getByRole('dialog', { name: 'Nova conta' });
  await nova.getByRole('radio', { name: /Parcelada/ }).click();
  await nova.getByLabel('Descrição').fill(descricao);
  await nova.getByLabel('Valor da parcela').fill('10000');
  await nova.getByLabel('Total de parcelas').fill('3');
  await nova.getByLabel('Juros a.m. (opcional)').fill('1,49');
  await nova.getByRole('switch', { name: /Débito automático/ }).check();
  await expect(nova.getByText(/^Serão lançadas 3 parcelas, de /)).toBeVisible();
  await expect(nova.getByText(/^Parcelas 1 a 3 · total de R\$\s300,00\.$/)).toBeVisible();

  const pedido = page.waitForRequest((r) => r.method() === 'POST' && /\/v1\/contas$/.test(r.url()));
  await nova.getByRole('button', { name: 'Salvar conta' }).click();
  expect((await pedido).postDataJSON()).toMatchObject({
    descricao,
    tipo: 'PARCELADA',
    valor: 100,
    parcelaInicial: 1,
    totalParcelas: 3,
    jurosMes: 1.49,
    competenciaFim: null,
    debitoAutomatico: true,
    valorVariavel: false,
  });
  await expect(nova).toBeHidden();
  await expect(page.getByRole('button', { name: `Ver todas as parcelas de ${descricao}` })).toBeVisible();
});
