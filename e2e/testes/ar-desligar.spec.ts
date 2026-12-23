import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { agoraFalso, arFalso } from './arCondicionadoFalso';

type Campos = Record<string, unknown>;

async function arQueGuarda(
  page: Page,
  rota: 'desligar-em' | 'limite-ligado',
  aoGravar: (horas: number | null) => Campos,
) {
  const enviados: unknown[] = [];
  let campos: Campos = {};
  await page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) =>
    route.fulfill({ json: { aparelhos: [arFalso(campos)], alertas: [] } }),
  );
  await page.route(new RegExp(`/casa-api/v1/ar-condicionado/${rota}$`), async (route) => {
    const corpo = route.request().postDataJSON() as { horas: number | null };
    enviados.push(corpo);
    campos = aoGravar(corpo.horas);
    await route.fulfill({ status: 204 });
  });
  return enviados;
}

const cartao = (page: Page) => page.getByLabel('Situação de Falso E2E');
const opcoesDe = (page: Page) => cartao(page).getByRole('group', { name: 'Desligar em' });

async function abrir(page: Page) {
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(cartao(page)).toBeVisible();
}

test('programa, troca e cancela o desligamento do ar', { tag: '@computador' }, async ({ page }, info) => {
  const enviados = await arQueGuarda(page, 'desligar-em', (horas) => ({
    desligaEm: horas === null ? null : `2026-12-14T${15 + horas}:00:00`,
  }));
  await abrir(page);
  await expect(opcoesDe(page).getByRole('button')).toHaveText(['1 h', '2 h', '4 h', '8 h']);
  await expect(cartao(page).getByRole('button', { name: 'Cancelar' })).toHaveCount(0);

  await opcoesDe(page).getByRole('button', { name: 'Desligar em 2 horas' }).click();
  await expect(cartao(page).getByText('Desliga às 17:00 (em 2h)')).toBeVisible();

  await opcoesDe(page).getByRole('button', { name: 'Desligar em 1 hora', exact: true }).click();
  await expect(cartao(page).getByText('Desliga às 16:00 (em 1h)')).toBeVisible();

  const cancelar = cartao(page).getByRole('button', { name: 'Cancelar o desligamento de Falso E2E' });
  if (info.project.name === 'celular') {
    for (const botao of [cancelar, ...(await opcoesDe(page).getByRole('button').all())]) {
      const caixa = (await botao.boundingBox())!;
      expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(44);
    }
  }
  await cancelar.click();
  await expect(cartao(page).getByText(/^Desliga às/)).toHaveCount(0);
  await expect(opcoesDe(page)).toBeVisible();
  expect(enviados).toEqual([2, 1, null].map((horas) => ({ aparelho: 'climate.e2e_falso', horas })));
});

test('desligamento recusado mostra a mensagem da API e os botões esperam a resposta', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  let responder: () => void = () => undefined;
  const espera = new Promise<void>((r) => (responder = r));
  await page.route(/\/casa-api\/v1\/ar-condicionado\/desligar-em$/, async (route) => {
    await espera;
    await route.fulfill({ status: 400, json: { mensagem: 'Só dá para programar com o ar ligado' } });
  });
  await abrir(page);
  const umaHora = opcoesDe(page).getByRole('button', { name: 'Desligar em 1 hora', exact: true });
  await umaHora.click();
  await expect(umaHora).toBeDisabled();
  responder();
  await expect(cartao(page).getByText('Só dá para programar com o ar ligado')).toBeVisible();
  await expect(umaHora).toBeEnabled();
});

test('ar desligado não oferece desligar e o sem conexão programado só deixa cancelar', async ({ page }) => {
  await agoraFalso(page, [
    arFalso({ modo: 'off', ligado: false }),
    arFalso({
      aparelho: 'climate.e2e_queda',
      nome: 'Queda E2E',
      modo: 'unavailable',
      ligado: false,
      minutosSemConexao: 2,
      desligaEm: '2026-12-14T17:00:00',
    }),
  ]);
  await abrir(page);
  await expect(opcoesDe(page)).toHaveCount(0);
  const queda = page.getByLabel('Situação de Queda E2E');
  await expect(queda.getByText('Desliga às 17:00 (em 2h)')).toBeVisible();
  await expect(queda.getByRole('button', { name: 'Cancelar o desligamento de Queda E2E' })).toBeVisible();
  await expect(queda.getByRole('group', { name: 'Desligar em' })).toHaveCount(0);
});

test('escolhe e tira o limite de horas ligado nos detalhes', async ({ page }) => {
  const enviados = await arQueGuarda(page, 'limite-ligado', (limiteLigadoHoras) => ({ limiteLigadoHoras }));
  await abrir(page);
  await cartao(page).getByRole('button', { name: 'Detalhes' }).click();
  const limite = cartao(page).getByRole('combobox', { name: 'Avisar se ficar ligado mais de' });
  await expect(limite).toHaveText('Não avisar');

  await limite.click();
  await page.getByRole('option', { name: '16 h' }).click();
  await expect(limite).toHaveText('16 h');
  await limite.click();
  await page.getByRole('option', { name: 'Não avisar' }).click();
  await expect(limite).toHaveText('Não avisar');
  expect(enviados).toEqual([16, null].map((horas) => ({ aparelho: 'climate.e2e_falso', horas })));
});

test('falha ao gravar o limite mostra o aviso e mantém o valor', async ({ page }) => {
  await agoraFalso(page, [arFalso({ limiteLigadoHoras: 8 })]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/limite-ligado$/, (route) =>
    route.fulfill({ status: 500, body: '' }),
  );
  await abrir(page);
  await cartao(page).getByRole('button', { name: 'Detalhes' }).click();
  const limite = cartao(page).getByRole('combobox', { name: 'Avisar se ficar ligado mais de' });
  await limite.click();
  await page.getByRole('option', { name: '20 h' }).click();
  await expect(cartao(page).getByText('Não foi possível gravar o limite de horas ligado.')).toBeVisible();
  await expect(limite).toHaveText('8 h');
});

test('não desligou é urgente no sino e ligado demais fica nos outros avisos', async ({ page }) => {
  const alerta = (tipo: string, nivel: string, titulo: string) => ({
    aparelho: 'climate.e2e_falso',
    nome: 'Falso E2E',
    nivel,
    tipo,
    titulo,
    detalhe: 'Detalhe do alerta.',
    desde: null,
  });
  const naoDesligou = 'Falso E2E: não desligou às 14:40';
  const demais = 'Falso E2E: ligado há 16h00';
  await agoraFalso(
    page,
    [arFalso({ naoDesligouEm: '2026-12-14T14:40:00' })],
    [alerta('NAO_DESLIGOU', 'CRITICO', naoDesligou), alerta('LIGADO_DEMAIS', 'AVISO', demais)],
  );
  await abrir(page);
  await expect(opcoesDe(page)).toBeVisible();
  const alertas = page.getByRole('region', { name: 'Alertas' });
  await expect(alertas.getByText(naoDesligou)).toBeVisible();
  await expect(alertas.getByText(demais)).toBeVisible();

  await page.locator('button[aria-haspopup="dialog"]').click();
  const outros = page.getByRole('list', { name: 'Outros avisos' });
  await expect(outros.getByText(demais, { exact: true })).toBeVisible();
  await expect(outros.getByText(naoDesligou, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('dialog').getByText(naoDesligou, { exact: true })).toBeVisible();
});

test('a programação e o limite ficam gravados na API', async ({ page, request }, info) => {
  const nome = `Programado ${info.project.name}`;
  const gravou = await request.post('/casa-api/v1/ar-condicionado', {
    headers: { 'X-API-KEY': process.env.E2E_API_KEY ?? '' },
    data: { aparelhos: [{ aparelho: `climate.e2e_programado_${info.project.name}`, nome, modo: 'cool' }] },
  });
  expect(gravou.status()).toBe(204);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const ar = page.getByLabel(`Situação de ${nome}`);
  await ar.getByRole('button', { name: 'Desligar em 2 horas' }).click();
  await expect(ar.getByText(/^Desliga às \d\d:\d\d/)).toBeVisible();
  await ar.getByRole('button', { name: 'Detalhes' }).click();
  await ar.getByRole('combobox', { name: 'Avisar se ficar ligado mais de' }).click();
  await page.getByRole('option', { name: '16 h' }).click();
  await expect(ar.getByRole('combobox', { name: 'Avisar se ficar ligado mais de' })).toHaveText('16 h');

  await page.reload();
  await expect(ar.getByText(/^Desliga às \d\d:\d\d/)).toBeVisible();
  await ar.getByRole('button', { name: `Cancelar o desligamento de ${nome}` }).click();
  await expect(ar.getByText(/^Desliga às/)).toHaveCount(0);
});
