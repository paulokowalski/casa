import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarNoInicio, sairEVoltar } from './apoio';

const GOOGLE = /\/casa-api\/v1\/agenda\/google$/;
const horasAtras = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

const estado = (e: object = {}) => ({
  disponivel: true,
  conectado: true,
  email: 'fulana@example.com',
  sincronizadoEm: horasAtras(0),
  erro: null,
  ...e,
});

const recusado = () => estado({ sincronizadoEm: horasAtras(5), erro: 'O Google recusou o acesso. Conecte de novo.' });

const faixa = (page: Page) => page.getByRole('status', { name: 'Situação do Google Agenda' });

test('Google parado aparece na Agenda, leva à configuração e some quando volta a sincronizar', async ({ page }) => {
  let resposta: object = recusado();
  await page.route(GOOGLE, (rota) => rota.fulfill({ json: resposta }));
  await entrar(page);
  await page.goto('/agenda');

  await expect(faixa(page)).toContainText('Google Agenda parado');
  await expect(faixa(page)).toContainText('O Google recusou o acesso. Conecte de novo.');
  await page.screenshot({ path: `e2e/.saida/agenda-google-${test.info().project.name}.png` });
  const botao = faixa(page).getByRole('button', { name: 'Ver configuração' });
  expect((await botao.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await botao.click();
  const dialogo = page.getByRole('dialog', { name: 'Configurar a agenda' });
  await expect(dialogo.getByText('Google Agenda', { exact: true })).toBeVisible();

  resposta = estado();
  await dialogo.getByRole('button', { name: 'Fechar', exact: true }).last().click();
  await expect(dialogo).toBeHidden();
  await expect(faixa(page)).toHaveCount(0);
});

test('resolver pela configuração tira o aviso da faixa e do sino', async ({ page }) => {
  let resposta: object = recusado();
  await page.route(GOOGLE, (rota) => rota.fulfill({ json: resposta }));
  await entrar(page);
  await page.goto('/agenda');
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  const avisoNoSino = painel.getByRole('button', { name: /Google Agenda parado/ });
  await page.getByRole('button', { name: /^Alertas/ }).click();
  await expect(avisoNoSino).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();

  await faixa(page).getByRole('button', { name: 'Ver configuração' }).click();
  resposta = estado();
  const dialogo = page.getByRole('dialog', { name: 'Configurar a agenda' });
  await dialogo.getByRole('button', { name: 'Fechar', exact: true }).last().click();
  await expect(dialogo).toBeHidden();
  await expect(faixa(page)).toHaveCount(0);

  await page.getByRole('button', { name: /^Alertas/ }).click();
  await expect(painel).toBeVisible();
  await expect(avisoNoSino).toHaveCount(0);
});

test('voltar para o app depois de alguns minutos confere o Google de novo', async ({ page }) => {
  let resposta: object = recusado();
  await page.route(GOOGLE, (rota) => rota.fulfill({ json: resposta }));
  await entrar(page);
  await page.goto('/agenda');
  await expect(faixa(page)).toBeVisible();

  resposta = estado({ sincronizadoEm: horasAtras(-1) });
  await sairEVoltar(page, 5);
  await expect(faixa(page)).toHaveCount(0);
});

for (const [caso, resposta] of [
  ['sincronizando', () => estado()],
  ['desconectado', () => estado({ conectado: false, sincronizadoEm: null })],
] as const)
  test(`Google ${caso} não mostra a faixa`, async ({ page }) => {
    await page.route(GOOGLE, (rota) => rota.fulfill({ json: resposta() }));
    await entrar(page);
    const respondeu = page.waitForResponse(GOOGLE);
    await page.goto('/agenda');
    await respondeu;
    await expect(page.getByRole('button', { name: 'Configurar a agenda' })).toBeVisible();
    await expect(faixa(page)).toHaveCount(0);
  });

test('se a consulta do Google falha, a Agenda abre sem a faixa', async ({ page }) => {
  await page.route(GOOGLE, (rota) => rota.fulfill({ status: 503, json: {} }));
  await entrar(page);
  const respondeu = page.waitForResponse(GOOGLE);
  await page.goto('/agenda?visao=programacao');
  await respondeu;
  await expect(page.getByRole('region', { name: 'Programação' })).toBeVisible();
  await expect(faixa(page)).toHaveCount(0);
});

test('Google parado entra no sino e leva à Agenda', async ({ page }) => {
  await page.route(GOOGLE, (rota) => rota.fulfill({ json: recusado() }));
  await entrarNoInicio(page);

  await page.getByRole('button', { name: /^Alertas/ }).click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await painel.getByRole('button', { name: /Google Agenda parado/ }).click();
  await expect(page).toHaveURL(/\/agenda/);
});
