import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar, entrarNoInicio, unico } from './apoio';

test.describe.configure({ mode: 'default' });
test.skip(({ isMobile }) => isMobile, 'as contas de um projeto agrupariam as do outro');

async function token(page: Page): Promise<{ token: string; pessoaId: number }> {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  return { token: sessao.token, pessoaId: sessao.usuario.id };
}

/** Cadastra pela API uma conta de um mês só que vence hoje; devolve o id para apagar no fim. */
async function contaVencendoHoje(page: Page, descricao: string): Promise<string> {
  const { token: t, pessoaId } = await token(page);
  const hoje = new Date();
  const resposta = await page.request.post('/casa-api/v1/contas', {
    headers: { Authorization: `Bearer ${t}` },
    data: {
      pessoaId,
      categoriaId: null,
      descricao,
      tipo: 'UNICA',
      valor: 50,
      diaVencimento: hoje.getDate(),
      competenciaInicio: `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`,
      valorVariavel: false,
      debitoAutomatico: false,
    },
  });
  expect(resposta.status()).toBe(201);
  return ((await resposta.json()) as { id: string }).id;
}

async function apagarContas(page: Page, ids: string[]) {
  const { token: t } = await token(page);
  for (const id of ids)
    await page.request.delete(`/casa-api/v1/contas/${id}`, { headers: { Authorization: `Bearer ${t}` } });
}

async function abrirAlertas(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /^Alertas: \d+ novos?$/ }).click();
  return page.getByRole('dialog', { name: 'Alertas' });
}

test(
  'conta que vence hoje aparece no sino e leva para a Gestão Financeira',
  { tag: '@computador' },
  async ({ page }) => {
    await entrar(page);
    const descricao = `Conta E2E ${unico()}`;
    const id = await contaVencendoHoje(page, descricao);
    try {
      await page.goto('/');
      const alertas = await abrirAlertas(page);
      await alertas.getByRole('button', { name: `${descricao} vence hoje` }).click();
      await expect(page).toHaveURL(/\/gestao-financeira/);
      await expect(alertas).toBeHidden();
    } finally {
      await apagarContas(page, [id]);
    }
  },
);

test('mais de 3 contas vencendo viram um alerta só no sino, com o total', { tag: '@computador' }, async ({ page }) => {
  await entrar(page);
  const prefixo = `Lote E2E ${unico()}`;
  const ids: string[] = [];
  try {
    for (const n of [1, 2, 3, 4]) ids.push(await contaVencendoHoje(page, `${prefixo} ${n}`));
    await page.goto('/');
    const alertas = await abrirAlertas(page);
    await expect(alertas.getByRole('button', { name: /\d+ contas vencem até .*R\$/ })).toBeVisible();
    await expect(alertas.getByText(`${prefixo} 1 vence hoje`)).toHaveCount(0);
  } finally {
    await apagarContas(page, ids);
  }
});

test('o Início não mostra mais o Resumo do dia', { tag: '@computador' }, async ({ page }) => {
  await entrarNoInicio(page);
  await expect(page.getByText(/^Minhas finanças/)).toBeVisible();
  await expect(page.getByText('Resumo do dia')).toHaveCount(0);
});
