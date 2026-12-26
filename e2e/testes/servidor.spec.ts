import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarNoInicio } from './apoio';
import {
  internetDoDia,
  servidorAgora,
  servidorHost,
  simularServidor,
  ventilacaoAgora,
  ventilacaoDoDia,
} from './servidorFalso';

const FORA_DO_AR = { nome: 'HD teste', caminho: '/mnt/hd-teste' };
const MIDIA_ENCHENDO = { nome: 'Mídia teste', crescimentoPorDia: 2 * 1024 ** 3, diasParaEncher: 45 };
const TODOS_SAUDAVEIS = 'todos saudáveis';

const agoraDosDiscos = (page: Page) => page.getByRole('region', { name: 'Agora' });

test('disco que caiu aparece como fora do ar, sem dizer que todos estão saudáveis', async ({ page }) => {
  await simularServidor(page, { agora: servidorAgora({ discosForaDoAr: [FORA_DO_AR] }) });
  await entrar(page);
  await page.goto('/servidor?aba=discos');

  const texto = 'HD teste fora do ar: não está montado em /mnt/hd-teste ou não responde.';
  await expect(page.getByRole('alert').filter({ hasText: texto })).toBeVisible();
  await expect(page.getByText(/^1 fora do ar · Lido às/)).toBeVisible();
  expect(await page.getByText(TODOS_SAUDAVEIS).count()).toBe(0);

  await page.getByRole('tab', { name: 'Visão geral' }).click();
  await expect(page.getByRole('alert').filter({ hasText: texto })).toBeVisible();
});

test('discos no lugar mostram todos saudáveis e nenhum aviso', async ({ page }) => {
  await simularServidor(page);
  await entrar(page);
  await page.goto('/servidor?aba=discos');

  await expect(page.getByText(/^SMART: todos saudáveis · Lido às/)).toBeVisible();
  expect(await agoraDosDiscos(page).getByRole('alert').count()).toBe(0);
});

test('sem conferir as montagens a tela diz que a lista pode estar incompleta', async ({ page }) => {
  await simularServidor(page, { agora: servidorAgora({ discosConferidos: false }) });
  await entrar(page);
  await page.goto('/servidor?aba=discos');

  await expect(agoraDosDiscos(page).getByRole('alert')).toContainText('Não deu para conferir os discos do host');
  expect(await page.getByText(TODOS_SAUDAVEIS).count()).toBe(0);
});

test('disco enchendo avisa na aba Discos e no sino, que leva até ela', async ({ page }) => {
  await simularServidor(page, {
    previsoes: [MIDIA_ENCHENDO, { ...MIDIA_ENCHENDO, nome: 'Folgado', diasParaEncher: 61 }],
  });
  await entrarNoInicio(page);

  await page.getByRole('button', { name: /^Alertas/ }).click();
  await page
    .getByRole('dialog', { name: 'Alertas' })
    .getByRole('button', { name: /Disco enchendo no servidor/ })
    .click();

  await expect(page).toHaveURL(/\/servidor\?aba=discos$/);
  await expect(agoraDosDiscos(page).getByRole('alert')).toHaveText(
    'Mídia teste enche em cerca de 45 dias: cresce 2 GB por dia.',
  );
});

test('previsão que falha avisa na aba Discos, mantém o último aviso e se recupera', async ({ page }) => {
  await simularServidor(page);
  let falhar = true;
  await page.route(/\/v1\/servidor\/discos\/previsao$/, (route) =>
    falhar
      ? route.fulfill({ status: 503, json: { mensagem: 'Banco de teste fora do ar' } })
      : route.fulfill({ json: [MIDIA_ENCHENDO] }),
  );
  await entrar(page);
  await page.goto('/servidor?aba=discos');
  const semCalcular = agoraDosDiscos(page).getByText('Não deu para calcular agora quando os discos enchem.');
  const enchendo = agoraDosDiscos(page).getByText(/^Mídia teste enche em cerca de 45 dias/);
  await expect(semCalcular).toBeVisible();
  expect(await enchendo.count()).toBe(0);

  falhar = false;
  await page.getByRole('button', { name: 'Atualizar agora' }).click();
  await expect(enchendo).toBeVisible();
  await expect(semCalcular).toBeHidden();

  falhar = true;
  await page.getByRole('button', { name: 'Atualizar agora' }).click();
  await expect(semCalcular).toBeVisible();
  expect(await enchendo.count()).toBe(1);
});

test('um alerta do servidor não esconde no sino que o monitor parou', async ({ page }) => {
  await simularServidor(page, {
    host: servidorHost({
      desatualizado: true,
      alertas: { alertados: ['CPU quente de teste'], pendentes: [], verificadoEm: null },
    }),
  });
  await entrarNoInicio(page);

  await page.getByRole('button', { name: /^Alertas/ }).click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await expect(painel.getByText('Servidor com 1 alerta')).toBeVisible();
  await expect(painel.getByText('O monitor do servidor parou de enviar dados.')).toBeVisible();
});

test('"Nenhum problema" só aparece com a verificação dos alertas em dia', async ({ page }) => {
  await simularServidor(page);
  await entrar(page);
  await page.goto('/servidor?aba=sistema');
  await expect(page.getByText('Nenhum problema', { exact: true })).toBeVisible();

  await simularServidor(page, { host: servidorHost({ desatualizado: true }) });
  await page.getByRole('button', { name: 'Atualizar agora' }).click();
  await expect(page.getByText('Sem verificação recente', { exact: true })).toBeVisible();
  expect(await page.getByText('Nenhum problema', { exact: true }).count()).toBe(0);
});

test('falha ao ler os eventos aparece com "Tentar de novo", na aba Sistema e na Internet', async ({ page }) => {
  await simularServidor(page);
  let falhar = true;
  await page.route(/\/v1\/servidor\/eventos\?/, (route) =>
    falhar
      ? route.fulfill({ status: 503, json: { mensagem: 'Banco de teste fora do ar' } })
      : route.fulfill({
          json: [{ quando: '2026-12-26T09:00:00', tipo: 'internet', nivel: 'info', mensagem: 'IP de teste mudou' }],
        }),
  );
  await page.route(/\/v1\/servidor\/internet\/dia\?/, (route) => route.fulfill({ json: internetDoDia(0) }));
  await entrar(page);
  await page.goto('/servidor?aba=internet');
  await expect(page.getByText('Banco de teste fora do ar')).toBeVisible();
  expect(await page.getByText(/Nenhum evento/).count()).toBe(0);

  await page.getByRole('tab', { name: 'Sistema' }).click();
  await expect(page.getByText('Banco de teste fora do ar')).toBeVisible();
  expect(await page.getByText(/Nenhum evento/).count()).toBe(0);
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('IP de teste mudou')).toBeVisible();
  await expect(page.getByText('Banco de teste fora do ar')).toBeHidden();

  falhar = true;
  await page.getByRole('button', { name: 'Atualizar agora' }).click();
  await expect(page.getByText('Banco de teste fora do ar')).toBeVisible();
  expect(await page.getByText('IP de teste mudou').count()).toBe(1);
});

test('com o Home Assistant parado a ventilação não mostra temperatura antiga como atual', async ({ page }) => {
  await simularServidor(page);
  await page.route(/\/v1\/servidor\/ventilacao$/, (route) =>
    route.fulfill({ json: ventilacaoAgora({ desatualizado: true }) }),
  );
  await entrar(page);
  await page.goto('/servidor?aba=ventilacao');

  await expect(
    page.getByRole('alert').filter({ hasText: 'O Home Assistant não manda leitura desde 26/12, 07:15' }),
  ).toBeVisible();
  await expect(page.getByText('leitura antiga', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Sem leitura', { exact: true })).toHaveCount(2);
  await expect(page.getByText('41,0 °C', { exact: true })).toBeVisible();
  expect(await page.getByText('52,0 °C', { exact: true }).count()).toBe(0);
  expect(await page.getByText('Ligadas', { exact: true }).count()).toBe(0);
});

for (const { aba, rota, doDia, texto } of [
  { aba: 'internet', rota: 'internet', doDia: internetDoDia, texto: (minutos: number) => `${minutos}min` },
  {
    aba: 'ventilacao',
    rota: 'ventilacao',
    doDia: ventilacaoDoDia,
    texto: (minutos: number) => `Ligadas ${minutos}min`,
  },
]) {
  test(`aba ${aba}: resposta atrasada de um dia não aparece no dia escolhido depois`, async ({ page }) => {
    await simularServidor(page);
    let soltar = () => {};
    const atraso = new Promise<void>((resolve) => (soltar = resolve));
    await page.route(new RegExp(`/v1/servidor/${rota}/dia\\?`), async (route) => {
      const lento = route.request().url().includes('2026-12-10');
      if (lento) await atraso;
      await route.fulfill({ json: doDia(lento ? 11 : 22) });
    });
    await page.route(/\/v1\/servidor\/ventilacao$/, (route) => route.fulfill({ json: ventilacaoAgora() }));
    await entrar(page);
    await page.goto(`/servidor?aba=${aba}`);
    const dia = page.getByLabel('Dia', { exact: true });

    await dia.fill('2026-12-10');
    await dia.fill('2026-12-11');
    await expect(page.getByText(texto(22)).first()).toBeVisible();
    const chegou = page.waitForResponse((r) => r.url().includes('2026-12-10'));
    soltar();
    await (await chegou).finished();
    await page.waitForTimeout(300);

    expect(await page.getByText(texto(11)).count()).toBe(0);
    await expect(page.getByText(texto(22)).first()).toBeVisible();
  });
}
