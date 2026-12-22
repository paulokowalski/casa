import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

test('mostra as faturas do cartão por mês de vencimento, com filtros nas compras', async ({ page }, info) => {
  await entrar(page);
  await page.goto('/cartoes');
  await expect(page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' })).toBeVisible();
  await page.screenshot({ path: info.outputPath(`cartoes-${info.project.name}.png`), fullPage: true });

  // dados.sql do casa-api: no E2E CARTAO, TV E2E (R$ 300 em 3x, comprada em 15/01/2031) e MERCADO E2E (R$ 50 à vista)
  await page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' }).click();
  const janela = page.getByRole('dialog', { name: /Faturas · E2E CARTAO/ });

  const resumo = janela.getByRole('region', { name: 'Fatura selecionada' });
  await expect(resumo.getByText('Fatura de fevereiro de 2031')).toBeVisible();
  await expect(resumo.getByLabel('Valor da fatura')).toHaveText(/R\$\s150,00/);

  await expect(resumo.getByText('A vencer')).toBeVisible();

  const fevereiro = janela.getByRole('region', { name: 'Compras da fatura de fevereiro de 2031' });
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();
  await expect(fevereiro.getByText('MERCADO E2E')).toBeVisible();
  await expect(fevereiro.getByText('1/3', { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath(`faturas-${info.project.name}.png`), fullPage: true });

  await fevereiro.getByRole('button', { name: 'Parceladas' }).click();
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();
  await expect(fevereiro.getByText('MERCADO E2E')).toHaveCount(0);

  await fevereiro.getByRole('button', { name: 'Todas' }).click();
  await fevereiro.getByLabel('Buscar compra').fill('mercado');
  await expect(fevereiro.getByText('MERCADO E2E')).toBeVisible();
  await expect(fevereiro.getByText('TV E2E')).toHaveCount(0);

  await fevereiro.getByLabel('Buscar compra').fill('nada assim');
  await expect(fevereiro.getByText('Nenhuma compra com esses filtros.')).toBeVisible();
  await fevereiro.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();

  await janela.getByRole('button', { name: /^abril de 2031: R\$\s100,00/ }).click();
  await expect(resumo.getByText('Fatura de abril de 2031')).toBeVisible();
  await expect(resumo.getByLabel('Valor da fatura')).toHaveText(/R\$\s100,00/);
  const abril = janela.getByRole('region', { name: 'Compras da fatura de abril de 2031' });
  await expect(abril.getByText('3/3', { exact: true })).toBeVisible();
  await expect(abril.getByText('MERCADO E2E')).toHaveCount(0);
});

test('marca e desmarca a fatura de março como paga', async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'os dois projetos pagariam a mesma fatura do banco de teste');
  await entrar(page);
  await page.goto('/cartoes');
  await page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' }).click();
  const janela = page.getByRole('dialog', { name: /Faturas · E2E CARTAO/ });
  const resumo = janela.getByRole('region', { name: 'Fatura selecionada' });

  await janela.getByRole('button', { name: /^março de 2031: R\$\s100,00/ }).click();
  await expect(resumo.getByText('Fatura de março de 2031')).toBeVisible();
  await resumo.getByRole('button', { name: 'Marcar como paga' }).click();
  await expect(resumo.getByText(/^Paga em \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await resumo.getByRole('button', { name: 'Desmarcar pagamento' }).click();
  await expect(resumo.getByText('A vencer')).toBeVisible();
});

test('o cartão guarda o dia de fechamento e avisa quando falta o vencimento', async ({ page }, info) => {
  const nome = `FECHAMENTO ${unico()}`.toUpperCase();
  await entrar(page);
  await page.goto('/cartoes');
  await page.getByRole('button', { name: 'Novo cartão' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo cartão' });
  await novo.getByLabel('Nome do cartão').fill(nome);
  await novo.getByLabel('Dia de fechamento da fatura').fill('25');
  await expect(novo.getByText('Preencha também o vencimento para o cálculo valer')).toBeVisible();
  await novo.getByLabel('Dia de vencimento da fatura').fill('5');
  await expect(novo.getByText(/^Compra a partir desse dia vai para a fatura seguinte/)).toBeVisible();
  await page.screenshot({ path: info.outputPath(`fechamento-${info.project.name}.png`) });
  await novo.getByRole('button', { name: 'Cadastrar' }).click();
  await expect(page.getByText('Cartão cadastrado.')).toBeVisible();

  const cartao = page.getByRole('listitem').filter({ hasText: nome });
  await expect(cartao.getByText('Fecha dia 25 · Vence dia 5')).toBeVisible();
  await cartao.screenshot({ path: info.outputPath(`cartao-${info.project.name}.png`) });

  await page.getByRole('button', { name: `Editar ${nome}` }).click();
  await expect(page.getByLabel('Dia de fechamento da fatura')).toHaveValue('25');
});
