import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarConta, criarPessoa, entrarComo, mesDistante } from './contasDeTeste';

async function entrarComAtrasadas(page: Page, descricoes: string[], meses = -1): Promise<void> {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  for (const [i, descricao] of descricoes.entries())
    await criarConta(page, pessoa.id, { descricao, valor: 50, meses: meses - i, dia: 10 });
  await entrarComo(page, pessoa);
  await page.goto('/');
}

async function abrirAlertas(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /^Alertas: \d+ novos?$/ }).click();
  return page.getByRole('dialog', { name: 'Alertas' });
}

test('marcar como paga no sino não sai da tela, tira o aviso e dá para desfazer', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E']);
  const alertas = await abrirAlertas(page);
  const aviso = alertas.getByRole('button', { name: /Luz E2E atrasada/ });
  const marcar = alertas.getByRole('button', { name: 'Marcar Luz E2E como paga' });
  await page.screenshot({ path: `e2e/.saida/sino-pagamento-${test.info().project.name}.png` });
  expect((await marcar.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await marcar.click();
  await expect(aviso).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(aviso).toBeVisible();
  await page.reload();
  await expect((await abrirAlertas(page)).getByRole('button', { name: /Luz E2E atrasada/ })).toBeVisible();
});

test('se a gravação falhar, o aviso volta e a tela mostra o erro', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E']);
  await page.route(/\/v1\/contas\/lancamentos\/[^?]+$/, (r) => r.fulfill({ status: 500, json: {} }));
  const alertas = await abrirAlertas(page);

  await alertas.getByRole('button', { name: 'Marcar Luz E2E como paga' }).click();

  await expect(page.getByText('Não foi possível atualizar a conta.')).toBeVisible();
  await expect(alertas.getByRole('button', { name: /Luz E2E atrasada/ })).toBeVisible();
});

test('dois toques seguidos marcam só a conta tocada', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E', 'Gás E2E']);
  const alertas = await abrirAlertas(page);
  await expect(alertas.getByRole('button', { name: /^Marcar .* como paga$/ })).toHaveCount(2);
  let pedidos = 0;
  page.on('request', (r) => {
    if (r.method() === 'PATCH') pedidos++;
  });

  await alertas
    .getByRole('button', { name: /^Marcar .* como paga$/ })
    .first()
    .dblclick();

  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible();
  await expect(alertas.getByRole('button', { name: /^Marcar .* como paga$/ })).toHaveCount(1);
  expect(pedidos).toBe(1);
});

test('com quatro ou mais, o aviso é um só, sem botão, e abre o mês da mais antiga', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E', 'Gás E2E', 'Água E2E', 'Internet E2E']);
  const alertas = await abrirAlertas(page);
  await expect(alertas.getByRole('button', { name: /como paga$/ })).toHaveCount(0);

  await alertas.getByRole('button', { name: /4 atrasadas: R\$\s200/ }).click();

  const { ano, mes } = mesDistante(-4);
  await expect(page).toHaveURL(new RegExp(`/gestao-financeira\\?ano=${ano}&mes=${mes}$`));
  await expect(page.getByRole('checkbox', { name: 'Marcar Internet E2E como paga' })).toBeVisible();
});

test('com Finanças aberta, o sino e a tabela acompanham um ao outro', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E']);
  const { ano, mes } = mesDistante(-1);
  await page.goto(`/gestao-financeira?ano=${ano}&mes=${mes}`);
  const alertas = await abrirAlertas(page);
  await alertas.getByRole('button', { name: 'Marcar Luz E2E como paga' }).click();
  await expect(page.getByText('Luz E2E marcada como paga.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('checkbox', { name: 'Desmarcar Luz E2E como paga' }).click();
  await expect((await abrirAlertas(page)).getByRole('button', { name: /Luz E2E atrasada/ })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('checkbox', { name: 'Marcar Luz E2E como paga', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Alertas: nenhum' })).toBeVisible();
});

test('com Finanças aberta em outro mês, o aviso troca a tela para o mês da conta', async ({ page }) => {
  await entrarComAtrasadas(page, ['Luz E2E']);
  await page.goto('/gestao-financeira?ano=2031&mes=1');
  await expect(page.getByRole('combobox', { name: 'Mês' })).toHaveText('Janeiro');

  await (await abrirAlertas(page)).getByRole('button', { name: /Luz E2E atrasada/ }).click();

  const { ano, mes } = mesDistante(-1);
  await expect(page).toHaveURL(new RegExp(`ano=${ano}&mes=${mes}$`));
  await expect(page.getByRole('checkbox', { name: 'Marcar Luz E2E como paga' })).toBeVisible();
});

test('fatura marcada em Finanças aparece paga na tela Cartões', { tag: '@computador' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'os dois projetos pagariam a mesma fatura do banco de teste');
  await entrar(page);
  await page.goto('/gestao-financeira?ano=2031&mes=4');
  await page.getByRole('combobox', { name: 'Pessoa' }).click();
  await page.getByRole('option', { name: 'E2E COMPRADOR' }).click();
  await page.getByRole('checkbox', { name: 'Marcar Fatura E2E CARTAO como paga' }).click();
  await expect(page.getByRole('checkbox', { name: 'Desmarcar Fatura E2E CARTAO como paga' })).toBeVisible();
  await page.screenshot({ path: 'e2e/.saida/fatura-em-financas.png', fullPage: true });

  await page.goto('/cartoes');
  await page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' }).click();
  const janela = page.getByRole('dialog', { name: /Faturas · E2E CARTAO/ });
  await janela.getByRole('button', { name: /^abril de 2031: / }).click();
  await expect(janela.getByText(/^Paga em \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await janela.getByRole('button', { name: 'Desmarcar pagamento' }).click();
  await expect(janela.getByText('A vencer')).toBeVisible();
});

for (const descricoes of [['Luz E2E'], ['Luz E2E', 'Gás E2E']])
  test(`Esc fecha o painel logo depois de marcar como paga, com ${descricoes.length} no sino`, async ({ page }) => {
    await entrarComAtrasadas(page, descricoes);
    const alertas = await abrirAlertas(page);
    await expect(alertas.getByRole('button', { name: 'Marcar Luz E2E como paga' })).toBeVisible();

    await page.evaluate(
      () =>
        new Promise<void>((pronto) => {
          const botao = document.querySelector<HTMLElement>('[aria-label="Marcar Luz E2E como paga"]')!;
          const observador = new MutationObserver(() => {
            if (botao.isConnected) return;
            observador.disconnect();
            document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            pronto();
          });
          observador.observe(document.body, { childList: true, subtree: true });
          botao.focus();
          botao.click();
        }),
    );

    await expect(alertas).toBeHidden();
  });
