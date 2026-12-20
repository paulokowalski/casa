import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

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

/** Espera o aviso aparecer no resumo do Início, abrindo o "Mostrar mais" se ele estiver entre os escondidos. */
async function verAviso(page: Page, aviso: Locator) {
  await expect(async () => {
    const mais = page.getByRole('button', { name: /^Mostrar mais/ });
    if (await mais.isVisible()) await mais.click();
    await expect(aviso).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
}

test('conta que vence hoje vira um aviso com "Paguei", que marca a conta como paga', async ({ page }) => {
  await entrar(page);
  const descricao = `Conta E2E ${unico()}`;
  const id = await contaVencendoHoje(page, descricao);
  try {
    await page.goto('/');
    const aviso = page.getByRole('listitem').filter({ hasText: `${descricao} vence hoje` });
    await verAviso(page, aviso);

    const pagou = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().includes('/contas/lancamentos/'));
    // click e não check: a caixinha só fica marcada enquanto grava, e o aviso some logo depois
    await aviso.getByRole('checkbox', { name: 'Paguei' }).click();
    expect((await pagou).postDataJSON()).toEqual({ paga: true });
    await expect(aviso).toHaveCount(0);
  } finally {
    await apagarContas(page, [id]);
  }
});

test('mais de 3 contas vencendo viram um aviso só, com o total', async ({ page }) => {
  await entrar(page);
  const prefixo = `Lote E2E ${unico()}`;
  const ids: string[] = [];
  try {
    for (const n of [1, 2, 3, 4]) ids.push(await contaVencendoHoje(page, `${prefixo} ${n}`));
    await page.goto('/');
    const agrupado = page.getByRole('listitem').filter({ hasText: /\d+ contas vencem até/ });
    await verAviso(page, agrupado);
    await expect(agrupado.getByRole('checkbox', { name: 'Paguei' })).toHaveCount(0);
    await expect(page.getByRole('listitem').filter({ hasText: `${prefixo} 1 vence hoje` })).toHaveCount(0);
  } finally {
    await apagarContas(page, ids);
  }
});
