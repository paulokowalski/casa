import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';

const RETORNO = /\/casa-api\/v1\/geracao-solar\/retorno\?/;
const SISTEMA = /\/casa-api\/v1\/geracao-solar\/sistema$/;
const DIARIA = /\/casa-api\/v1\/geracao-solar\/2026\/(\d+)$/;
const SAUDE = /\/casa-api\/v1\/geracao-solar\/saude$/;

const retorno = (r: object = {}) => ({
  tarifa: 0.95,
  kwhDoMes: 300,
  kwhDoAno: 5000,
  kwhDesdeAInstalacao: 7400,
  kwhDoMesNoAnoPassado: 400,
  desde: '2025-11',
  economiaDoMes: 285,
  economiaDoAno: 4750,
  economiaDesdeAInstalacao: 7030,
  custo: 25000,
  devolvido: 0.28,
  mesesParaPagar: 26,
  ...r,
});

async function abrirEnergia(page: Page) {
  await page.route(SAUDE, (rota) => rota.fulfill({ json: { situacao: 'OK', alertas: [], ultimaLeitura: null } }));
  await entrar(page);
  await page.goto('/energia?ano=2025&mes=11');
}

test('com tarifa e custo mostra a economia e quanto do sistema já voltou', async ({ page }) => {
  const pedidos: string[] = [];
  await page.route(RETORNO, (rota) => {
    pedidos.push(rota.request().url());
    return rota.fulfill({ json: retorno() });
  });
  await abrirEnergia(page);

  await expect(page.getByRole('heading', { name: 'Economia em novembro' })).toBeVisible();
  await expect(page.getByText(/^R\$\s285,00$/)).toBeVisible();
  await expect(page.getByText('−25% sobre nov/2024')).toBeVisible();
  await expect(page.getByText(/^R\$\s4\.750,00$/)).toBeVisible();
  await expect(page.getByText('Estimativa pela tarifa de R$\u00a00,95/kWh')).toBeVisible();
  await expect(page.getByText(/^R\$\s7\.030,00$/)).toBeVisible();
  await expect(page.getByText('desde nov/2025')).toBeVisible();
  await expect(page.getByText('28%')).toBeVisible();
  await expect(page.getByText('devolvido · faltam ~26 meses')).toBeVisible();
  expect(pedidos.some((u) => u.endsWith('retorno?ano=2025&mes=11'))).toBe(true);
  await page.screenshot({ path: `e2e/.saida/energia-retorno-${test.info().project.name}.png`, fullPage: true });
});

test('sem tarifa pede para informar a tarifa no Início', async ({ page }) => {
  await page.route(RETORNO, (rota) =>
    rota.fulfill({
      json: retorno({
        tarifa: null,
        economiaDoMes: null,
        economiaDoAno: null,
        economiaDesdeAInstalacao: null,
        devolvido: null,
        mesesParaPagar: null,
      }),
    }),
  );
  await abrirEnergia(page);

  await expect(page.getByText('Informe a tarifa no Início')).toHaveCount(3);
});

test('sem custo convida a informar e grava o custo e a data pelo diálogo', async ({ page }) => {
  let gravado: unknown = null;
  await page.route(RETORNO, (rota) =>
    rota.fulfill({ json: gravado ? retorno() : retorno({ custo: null, devolvido: null, mesesParaPagar: null }) }),
  );
  await page.route(SISTEMA, (rota) => {
    if (rota.request().method() === 'PUT') {
      gravado = rota.request().postDataJSON();
      return rota.fulfill({ json: gravado });
    }
    return rota.fulfill({ json: { custo: null, instaladoEm: null } });
  });
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Informe quanto o sistema custou' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  await dialogo.getByLabel('Quanto custou (R$)').pressSequentially('25.000,00');
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toHaveValue('25.000,00');
  await dialogo.getByLabel('Data da instalação').fill('2025-11-10');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo).toBeHidden();
  expect(gravado).toEqual({ custo: 25000, instaladoEm: '2025-11-10' });
  await expect(page.getByText('devolvido · faltam ~26 meses')).toBeVisible();
});

test('o diálogo abre com o custo gravado e mostra o erro da gravação', async ({ page }) => {
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, (rota) =>
    rota.request().method() === 'PUT'
      ? rota.fulfill({ status: 400, json: { mensagem: 'A data da instalação não pode ser no futuro' } })
      : rota.fulfill({ json: { custo: 25000, instaladoEm: '2025-11-10' } }),
  );
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toHaveValue('25.000,00');
  await expect(dialogo.getByLabel('Data da instalação')).toHaveValue('2025-11-10');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo.getByText('A data da instalação não pode ser no futuro')).toBeVisible();
  await expect(dialogo).toBeVisible();
});

test('enquanto o custo gravado não chega, não dá para digitar nem salvar', async ({ page }) => {
  let liberar = () => {};
  const leitura = new Promise<void>((ok) => (liberar = ok));
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, async (rota) => {
    await leitura;
    await rota.fulfill({ json: { custo: 25000, instaladoEm: '2025-11-10' } });
  });
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toBeDisabled();
  await expect(dialogo.getByLabel('Data da instalação')).toBeDisabled();
  await expect(dialogo.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  liberar();

  await expect(dialogo.getByLabel('Quanto custou (R$)')).toHaveValue('25.000,00');
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toBeEnabled();
  await expect(dialogo.getByRole('button', { name: 'Salvar' })).toBeEnabled();
});

test('se a leitura do custo falha, avisa e não deixa gravar vazio por cima', async ({ page }) => {
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, (rota) => rota.fulfill({ status: 503, json: { mensagem: 'Serviço fora do ar' } }));
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  await expect(dialogo.getByRole('alert')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toBeDisabled();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();
});

test('apagar o custo de propósito grava vazio e mantém a data', async ({ page }) => {
  let gravado: unknown = null;
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, (rota) => {
    if (rota.request().method() === 'PUT') gravado = rota.request().postDataJSON();
    return rota.fulfill({ json: { custo: 25000, instaladoEm: '2025-11-10' } });
  });
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  await expect(dialogo.getByLabel('Quanto custou (R$)')).toHaveValue('25.000,00');
  const custo = dialogo.getByLabel('Quanto custou (R$)');
  await custo.press('End');
  for (const _ of '25.000,00') await custo.press('Backspace');
  await expect(custo).toHaveValue('');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo).toBeHidden();
  expect(gravado).toEqual({ custo: null, instaladoEm: '2025-11-10' });
});

test('letras no custo são ignoradas e salvar sem mudar mantém os centavos', async ({ page }) => {
  let gravado: unknown = null;
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, (rota) => {
    if (rota.request().method() === 'PUT') gravado = rota.request().postDataJSON();
    return rota.fulfill({ json: { custo: 25000.5, instaladoEm: '2025-11-10' } });
  });
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  const custo = dialogo.getByLabel('Quanto custou (R$)');
  await expect(custo).toHaveValue('25.000,50');
  await custo.press('End');
  await custo.pressSequentially('abc');
  await expect(custo).toHaveValue('25.000,50');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo).toBeHidden();
  expect(gravado).toEqual({ custo: 25000.5, instaladoEm: '2025-11-10' });
});

test('data digitada pela metade avisa e não apaga a data gravada', async ({ page }) => {
  const gravados: unknown[] = [];
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(SISTEMA, (rota) => {
    if (rota.request().method() === 'PUT') gravados.push(rota.request().postDataJSON());
    return rota.fulfill({ json: { custo: 25000, instaladoEm: '2025-11-10' } });
  });
  await abrirEnergia(page);

  await page.getByRole('button', { name: 'Alterar o custo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Custo do sistema solar' });
  const data = dialogo.getByLabel('Data da instalação');
  await expect(data).toHaveValue('2025-11-10');
  await data.focus();
  await data.press('Backspace');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo.getByText('Complete a data da instalação ou deixe o campo vazio')).toBeVisible();
  expect(gravados).toEqual([]);

  await data.fill('');
  await dialogo.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo).toBeHidden();
  expect(gravados).toEqual([{ custo: 25000, instaladoEm: null }]);
});

test('resposta atrasada de outro mês não troca a economia do mês aberto', async ({ page }) => {
  let liberar = () => {};
  const novembro = new Promise<void>((ok) => (liberar = ok));
  await page.route(RETORNO, async (rota) => {
    const atrasada = rota.request().url().endsWith('mes=11');
    if (atrasada) await novembro;
    await rota.fulfill({ json: retorno({ economiaDoMes: atrasada ? 111 : 222 }) });
  });
  await abrirEnergia(page);
  await page.getByRole('button', { name: 'Próximo mês' }).click();
  await expect(page.getByText(/^R\$\s222,00$/)).toBeVisible();

  const chegou = page.waitForResponse((r) => r.url().endsWith('retorno?ano=2025&mes=11'));
  liberar();
  await chegou;
  await expect(page.getByText(/^R\$\s222,00$/)).toBeVisible();
  await expect(page.getByText(/^R\$\s111,00$/)).toHaveCount(0);
});

test('ao voltar para o mês atual, a previsão espera os dias dele', async ({ page }) => {
  let liberar = () => {};
  const diasDeDezembro = new Promise<void>((ok) => (liberar = ok));
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00-03:00'));
  await page.route(RETORNO, (rota) => rota.fulfill({ json: retorno() }));
  await page.route(DIARIA, async (rota) => {
    const mes = DIARIA.exec(rota.request().url())?.[1];
    if (mes === '12') await diasDeDezembro;
    await rota.fulfill({ json: { valores: [{ data: `2026-${mes}-01`, valor: 20 }] } });
  });
  await abrirEnergia(page);
  await page.goto('/energia?ano=2026&mes=11');
  await expect(page.getByText('−25% sobre nov/2025')).toBeVisible();

  await page.getByRole('button', { name: 'Próximo mês' }).click();
  await expect(page.getByRole('heading', { name: 'Economia em dezembro' })).toBeVisible();
  await expect(page.getByText(/^R\$\s285,00$/)).toBeVisible();
  await expect(page.getByText(/^previsão: /)).toHaveCount(0);
  liberar();

  await expect(page.getByText(/^previsão: .* sobre dez\/2025$/)).toBeVisible();
});

test('se a economia falha, avisa e a geração continua aparecendo', async ({ page }) => {
  await page.route(RETORNO, (rota) => rota.fulfill({ status: 503, json: {} }));
  await abrirEnergia(page);

  await expect(page.getByText('Não foi possível calcular a economia.')).toBeVisible();
  await expect(page.getByText(/^Geração em /).first()).toBeVisible();
});
