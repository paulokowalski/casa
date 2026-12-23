import { expect, test, type Page, type Route } from '@playwright/test';
import { entrar } from './apoio';
import { agoraFalso, arFalso, tarifaDeUmReal } from './arCondicionadoFalso';

test('tela Ar-condicionado mostra cada ar, o esforço do compressor e os alertas', async ({ page, request }) => {
  // faz o papel do Home Assistant: grava a leitura do minuto com a chave de integração
  const gravou = await request.post('/casa-api/v1/ar-condicionado', {
    headers: { 'X-API-KEY': process.env.E2E_API_KEY ?? '' },
    data: {
      aparelhos: [
        {
          aparelho: 'climate.e2e_quarto',
          nome: 'Quarto E2E',
          modo: 'cool',
          ajustado: 23,
          ambiente: 25,
          filtro: 8,
          potencia: 1169,
        },
        { aparelho: 'climate.e2e_sala', nome: 'Sala E2E', modo: 'off', ajustado: 24, ambiente: 27 },
      ],
    },
  });
  expect(gravou.status()).toBe(204);

  await entrar(page);
  await page.goto('/ar-condicionado');

  const quarto = page.getByLabel('Situação de Quarto E2E');
  await expect(quarto).toBeVisible();
  await expect(quarto.getByText('25,0 °C')).toBeVisible();
  await expect(quarto.getByRole('group', { name: 'Potência agora' })).toHaveText(/1\.169 W/);
  await expect(quarto.getByText(/^Máximo/)).not.toContainText('W');
  await expect(quarto.getByText('Filtro 8%')).toBeHidden();
  await quarto.getByRole('button', { name: 'Detalhes' }).click();
  await expect(quarto.getByText('Filtro 8%')).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Esforço do compressor de Quarto E2E' })).toHaveAttribute(
    'aria-valuetext',
    'Máximo',
  );
  await expect(page.getByRole('meter', { name: 'Esforço do compressor de Sala E2E' })).toHaveAttribute(
    'aria-valuetext',
    'Desligado',
  );

  const alertas = page.getByRole('region', { name: 'Alertas' });
  await expect(alertas.getByText('Quarto E2E: ajustado em 23,0 °C')).toBeVisible();
  await expect(alertas.getByText(/filtro/i)).toHaveCount(0);

  const consumo = page.getByRole('region', { name: 'Consumo' });
  const aparelho = consumo.getByRole('group', { name: 'Aparelho' });
  await expect(consumo.getByRole('group', { name: /^Consumo · hoje: .* kWh$/ })).toBeVisible();
  await expect(
    consumo.getByRole('list', { name: 'Consumo por aparelho' }).getByRole('listitem', { name: 'Quarto E2E' }),
  ).toBeVisible();
  await consumo.getByRole('button', { name: '3 dias' }).click();
  await expect(consumo.getByRole('group', { name: /^Consumo · .* a .*: .* kWh$/ })).toBeVisible();

  await aparelho.getByRole('button', { name: 'Sala E2E' }).click();
  await expect(aparelho.getByRole('button', { name: 'Sala E2E' })).toHaveAttribute('aria-pressed', 'true');
  await expect(consumo.getByRole('listitem', { name: 'Quarto E2E' })).toHaveCount(0);

  await expect(page.getByRole('table', { name: 'Percentual ligado por hora' })).toBeHidden();
  await page.getByRole('button', { name: 'Quando cada ar fica ligado' }).click();
  await expect(page.getByRole('table', { name: 'Percentual ligado por hora' })).toBeVisible();
});

test('no celular a escolha do aparelho rola para o lado', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'celular', 'só o celular não cabe todas as abas');
  const longo = (n: number) => ({
    aparelho: `climate.e2e_nome_longo_${n}`,
    nome: `Ar com nome bem comprido ${n}`,
    modo: 'off',
    ajustado: 24,
    ambiente: 26,
  });
  const gravou = await request.post('/casa-api/v1/ar-condicionado', {
    headers: { 'X-API-KEY': process.env.E2E_API_KEY ?? '' },
    data: { aparelhos: [longo(1), longo(2), longo(3), longo(4)] },
  });
  expect(gravou.status()).toBe(204);

  await entrar(page);
  await page.goto('/ar-condicionado');
  const aparelho = page.getByRole('group', { name: 'Aparelho' });
  const ultima = aparelho.getByRole('button', { name: 'Ar com nome bem comprido 4' });
  await expect(ultima).not.toBeInViewport();
  await expect(async () => {
    await aparelho.hover();
    await page.mouse.wheel(3000, 0);
    await expect(ultima).toBeInViewport({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await ultima.click();
  await expect(ultima).toHaveAttribute('aria-pressed', 'true');
});

test('a tarifa pode ser trocada na tela do ar e vai para a API', async ({ page }) => {
  let gravada: number | null = null;
  await page.route(/\/v1\/geracao-solar\/tarifa$/, async (route) => {
    if (route.request().method() === 'PUT')
      gravada = (route.request().postDataJSON() as { reaisPorKwh: number }).reaisPorKwh;
    await route.fulfill({ json: { reaisPorKwh: gravada } });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');

  await page.getByRole('button', { name: /^tarifa R\$/ }).click();
  const campo = page.getByLabel('Tarifa por kWh');
  await campo.fill('0,93');
  await campo.press('Enter');
  await expect.poll(() => gravada).toBe(0.93);
  await expect(page.getByRole('button', { name: /^tarifa R\$\s0,93$/ })).toBeVisible();
});

test('a potência da etiqueta passa a ser a régua do esforço do compressor', async ({ page, request }, info) => {
  // cada projeto (celular e computador) tem o seu ar, porque a etiqueta gravada fica no banco
  const nome = `Etiqueta E2E ${info.project.name}`;
  const leitura = {
    aparelhos: [
      {
        aparelho: `climate.e2e_etiqueta_${info.project.name}`,
        nome,
        modo: 'cool',
        ajustado: 23,
        ambiente: 27,
        potencia: 1000,
      },
    ],
  };
  const gravar = () =>
    request.post('/casa-api/v1/ar-condicionado', {
      headers: { 'X-API-KEY': process.env.E2E_API_KEY ?? '' },
      data: leitura,
    });
  expect((await gravar()).status()).toBe(204);

  await entrar(page);
  await page.goto('/ar-condicionado');
  const cartao = page.getByLabel(`Situação de ${nome}`);
  const esforco = page.getByRole('meter', { name: `Esforço do compressor de ${nome}` });
  await expect(esforco).toHaveAttribute('aria-valuetext', 'Máximo');
  await cartao.getByRole('button', { name: 'Detalhes' }).click();
  await expect(cartao.getByText('pela temperatura (sem potência de referência)')).toBeVisible();

  await cartao.getByLabel('Potência da etiqueta (W)').fill('4000');
  await cartao.getByRole('button', { name: 'Salvar etiqueta' }).click();
  await expect(cartao.getByText('100% = 4.000 W, da etiqueta')).toBeVisible();

  expect((await gravar()).status()).toBe(204);
  await page.reload();
  await expect(esforco).toHaveAttribute('aria-valuetext', 'Baixo');
});

test('cada nível de alerta aparece com a sua cor', async ({ page }) => {
  const alerta = (nivel: string, tipo: string, titulo: string) => ({
    aparelho: 'climate.e2e_falso',
    nome: 'Falso E2E',
    nivel,
    tipo,
    titulo,
    detalhe: 'detalhe',
    desde: null,
  });
  await agoraFalso(
    page,
    [arFalso()],
    [
      alerta('CRITICO', 'COMPRESSOR_NO_MAXIMO', 'Alerta crítico E2E'),
      alerta('ATENCAO', 'AJUSTE_BAIXO', 'Alerta de atenção E2E'),
      alerta('AVISO', 'SEM_LEITURA', 'Alerta de aviso E2E'),
    ],
  );
  await entrar(page);
  await page.goto('/ar-condicionado');
  const alertas = page.getByRole('region', { name: 'Alertas' });
  const doAlerta = (titulo: string) => alertas.getByRole('alert').filter({ hasText: titulo });
  await expect(doAlerta('Alerta crítico E2E')).toHaveClass(/MuiAlert-colorError/);
  await expect(doAlerta('Alerta de atenção E2E')).toHaveClass(/MuiAlert-colorWarning/);
  await expect(doAlerta('Alerta de aviso E2E')).toHaveClass(/MuiAlert-colorInfo/);
});

test('sem nenhum alerta a seção Alertas não aparece', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(page.getByLabel('Situação de Falso E2E')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Alertas' })).toHaveCount(0);
});

test('sem nenhum ar com leitura a seção Agora explica', async ({ page }) => {
  await agoraFalso(page, []);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(page.getByRole('region', { name: 'Agora' }).getByText('Nenhum ar enviou leitura ainda.')).toBeVisible();
});

test('ar sem leitura recente fica marcado no cartão', async ({ page }) => {
  await agoraFalso(page, [arFalso({ desatualizado: true })]);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(page.getByLabel('Situação de Falso E2E').getByText('Sem leitura recente')).toBeVisible();
});

test('ar desligado com potência zero mostra 0 W no cartão', async ({ page }) => {
  await agoraFalso(page, [arFalso({ ligado: false, modo: 'off', potencia: 0 })]);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(page.getByLabel('Situação de Falso E2E').getByRole('group', { name: 'Potência agora' })).toHaveText(
    /0 W/,
  );
});

test('cada leitura que falha mostra o seu aviso', async ({ page }) => {
  const falha = (route: Route) => route.fulfill({ status: 500, body: '' });
  await page.route(/\/casa-api\/v1\/ar-condicionado$/, falha);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, falha);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(
    page.getByRole('region', { name: 'Agora' }).getByText('Não foi possível ler os ares agora.'),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Consumo' }).getByText('Não foi possível carregar o dia do ar.'),
  ).toBeVisible();

  await page.unroute(/\/casa-api\/v1\/ar-condicionado\/dia\?/);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/horas\?/, falha);
  await page.reload();
  await page.getByRole('button', { name: 'Quando cada ar fica ligado' }).click();
  await expect(page.getByText('Não foi possível carregar o uso por hora.')).toBeVisible();
});

test('a etiqueta apagada vai sem valor e a falha ao gravar mostra o aviso', async ({ page }) => {
  await agoraFalso(page, [arFalso({ potenciaNominal: 3000, referencia: 3000 })]);
  const enviados: unknown[] = [];
  let falhar = false;
  await page.route(/\/casa-api\/v1\/ar-condicionado\/potencia-nominal$/, async (route) => {
    enviados.push(route.request().postDataJSON());
    await route.fulfill(falhar ? { status: 500, body: '' } : { status: 204 });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  await page.getByRole('button', { name: 'Detalhes' }).click();

  const campo = page.getByLabel('Potência da etiqueta (W)');
  await expect(campo).toHaveValue('3000');
  await campo.fill('');
  await page.getByRole('button', { name: 'Salvar etiqueta' }).click();
  await expect.poll(() => enviados).toEqual([{ aparelho: 'climate.e2e_falso', watts: null }]);

  falhar = true;
  await campo.fill('2500');
  await page.getByRole('button', { name: 'Salvar etiqueta' }).click();
  await expect(page.getByText('Não foi possível gravar a potência da etiqueta.')).toBeVisible();
  expect(enviados.at(-1)).toEqual({ aparelho: 'climate.e2e_falso', watts: 2500 });
});

const comandosFalsos = async (
  page: Page,
  resposta: () => Parameters<Route['fulfill']>[0] = () => ({ status: 204 }),
) => {
  const enviados: unknown[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/comando$/, async (route) => {
    enviados.push(route.request().postDataJSON());
    await route.fulfill(resposta());
  });
  return enviados;
};

test('o cartão diz há quanto tempo está ligado, o consumo e o custo de hoje', async ({ page }) => {
  await tarifaDeUmReal(page);
  await agoraFalso(page, [
    arFalso(),
    arFalso({ aparelho: 'climate.e2e_queda', nome: 'Queda E2E', modo: 'unavailable', minutosSemConexao: 20 }),
  ]);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const falso = page.getByLabel('Situação de Falso E2E');
  await expect(falso.getByText('Ligado há 1h', { exact: true })).toBeVisible();
  await expect(falso.getByText(/^Hoje: 1h ligado · 0,8 kWh · R\$\s0,80$/)).toBeVisible();
  await expect(page.getByLabel('Situação de Queda E2E').getByText('Sem conexão há 20min')).toBeVisible();
});

test('vários toques viram um só comando e o número muda na hora', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });
  const subir = comandos.getByRole('button', { name: 'Subir temperatura de Falso E2E' });

  for (let i = 0; i < 3; i++) await subir.click();
  await expect(comandos.getByText('27,0 °C')).toBeVisible();
  await expect(comandos.getByRole('status')).toHaveText('Enviando...');
  expect(enviados).toEqual([]);
  await expect(comandos.getByText(/Comando enviado/)).toBeVisible();
  await expect(comandos.getByRole('status')).toHaveText('Ajustado');
  await expect(comandos.getByText('27,0 °C')).toBeVisible();
  expect(enviados).toEqual([{ aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 27 }]);
});

test('toque durante o envio não trava e manda só o último valor depois da resposta', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const enviados: unknown[] = [];
  let responder: () => void = () => undefined;
  const espera = new Promise<void>((r) => (responder = r));
  await page.route(/\/casa-api\/v1\/ar-condicionado\/comando$/, async (route) => {
    enviados.push((route.request().postDataJSON() as { temperatura: number }).temperatura);
    await espera;
    await route.fulfill({ status: 204 });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });
  const baixar = comandos.getByRole('button', { name: 'Baixar temperatura de Falso E2E' });

  await baixar.click();
  await expect.poll(() => enviados).toEqual([23]);
  await baixar.click();
  await baixar.click();
  await expect(comandos.getByText('21,0 °C')).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(enviados).toEqual([23]);
  responder();
  await expect.poll(() => enviados).toEqual([23, 21]);
});

test('temperatura recusada mostra o erro e volta ao valor da leitura', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await comandosFalsos(page, () => ({ status: 400, json: { mensagem: 'O ar não aceitou esse comando' } }));
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });

  await comandos.getByRole('button', { name: 'Subir temperatura de Falso E2E' }).click();
  await expect(comandos.getByText('25,0 °C')).toHaveCount(2);
  await expect(comandos.getByText('O ar não aceitou esse comando')).toBeVisible();
  await expect(comandos.getByText('24,0 °C')).toBeVisible();
});

test('desligar descarta a temperatura que ainda não foi enviada', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });

  await comandos.getByRole('button', { name: 'Subir temperatura de Falso E2E' }).click();
  await comandos.getByRole('button', { name: 'Desligar' }).click();
  await expect(comandos.getByText('24,0 °C')).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(enviados).toEqual([{ aparelho: 'climate.e2e_falso', acao: 'DESLIGAR' }]);
});

test('sair da tela envia a temperatura que estava esperando', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await page.getByRole('button', { name: 'Subir temperatura de Falso E2E' }).click();
  await page.getByRole('link', { name: 'Carros', exact: true }).first().click();
  await expect(page.getByLabel('Situação de Falso E2E')).toHaveCount(0);
  await expect.poll(() => enviados).toEqual([{ aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 25 }]);
});

test('ar sem conexão aparece no sino com o nome uma vez só', async ({ page }) => {
  const titulo = 'Falso E2E: sem conexão há 20 min';
  await agoraFalso(
    page,
    [arFalso({ modo: 'unavailable', ligado: false, minutosSemConexao: 20 })],
    [
      {
        aparelho: 'climate.e2e_falso',
        nome: 'Falso E2E',
        nivel: 'AVISO',
        tipo: 'SEM_CONEXAO',
        titulo,
        detalhe: 'Confira se o ar está na tomada e no Wi-Fi.',
        desde: null,
      },
    ],
  );
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(page.getByRole('region', { name: 'Alertas' }).getByText(titulo)).toBeVisible();
  await page.locator('button[aria-haspopup="dialog"]').click();
  await expect(page.getByRole('list', { name: 'Outros avisos' }).getByText(titulo, { exact: true })).toBeVisible();
});

test('ar ligado desliga e toques depois da resposta somam a partir do último enviado', async ({ page }) => {
  let leituras = 0;
  await page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) => {
    leituras++;
    return route.fulfill({ json: { aparelhos: [arFalso({ ajustado: 24 })], alertas: [] } });
  });
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });
  await expect(comandos.getByText('Ajustado')).toBeVisible();
  await expect(comandos.getByText('24,0 °C')).toBeVisible();

  await comandos.getByRole('button', { name: 'Desligar' }).click();
  await expect(comandos.getByText('Comando enviado. A leitura atualiza em até 1 minuto.')).toBeVisible();
  await expect.poll(() => leituras).toBeGreaterThan(1);

  for (let i = 0; i < 3; i++) {
    await comandos.getByRole('button', { name: 'Subir temperatura de Falso E2E' }).click();
    await expect.poll(() => enviados.length).toBe(i + 2);
  }
  await comandos.getByRole('button', { name: 'Baixar temperatura de Falso E2E' }).click();
  await expect
    .poll(() => enviados)
    .toEqual([
      { aparelho: 'climate.e2e_falso', acao: 'DESLIGAR' },
      { aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 25 },
      { aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 26 },
      { aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 27 },
      { aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 26 },
    ]);

  await comandos.getByRole('button', { name: 'Close' }).click();
  await expect(comandos.getByText(/Comando enviado/)).toHaveCount(0);
});

test('ar desligado liga, troca o modo e o comando vai só para o cartão clicado', async ({ page }) => {
  await agoraFalso(page, [
    arFalso({ modo: 'off', ligado: false }),
    arFalso({ aparelho: 'climate.e2e_outro', nome: 'Outro E2E' }),
  ]);
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });

  await expect(comandos.getByRole('button', { name: 'Desligar' })).toHaveCount(0);
  await comandos.getByRole('button', { name: 'Ligar' }).click();
  await expect.poll(() => enviados.length).toBe(1);

  await comandos.getByRole('button', { name: 'Detalhes' }).click();
  const modo = comandos.getByRole('combobox', { name: 'Modo' });
  await expect(modo).not.toContainText(/\w/);
  await modo.click();
  await page.getByRole('option', { name: 'Desumidificando' }).click();
  await expect
    .poll(() => enviados)
    .toEqual([
      { aparelho: 'climate.e2e_falso', acao: 'LIGAR' },
      { aparelho: 'climate.e2e_falso', acao: 'MODO', modo: 'dry' },
    ]);
  await expect(page.getByRole('group', { name: 'Comandos de Outro E2E' }).getByText(/Comando enviado/)).toHaveCount(0);
});

test('heat_cool aparece como Automático e a temperatura respeita 24 °C sem leitura e os limites', async ({ page }) => {
  await agoraFalso(page, [
    arFalso({ modo: 'heat_cool', ajustado: null }),
    arFalso({ aparelho: 'climate.e2e_frio', nome: 'Frio E2E', ajustado: 16 }),
    arFalso({ aparelho: 'climate.e2e_quente', nome: 'Quente E2E', ajustado: 30 }),
  ]);
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');

  const falso = page.getByRole('group', { name: 'Comandos de Falso E2E' });
  await falso.getByRole('button', { name: 'Detalhes' }).click();
  await expect(falso.getByRole('combobox', { name: 'Modo' })).toHaveText('Automático');
  await falso.getByRole('button', { name: 'Subir temperatura de Falso E2E' }).click();
  await expect.poll(() => enviados.length).toBe(1);
  expect(enviados).toEqual([{ aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 25 }]);
  await expect(page.getByRole('button', { name: 'Baixar temperatura de Frio E2E' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Subir temperatura de Frio E2E' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Subir temperatura de Quente E2E' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Baixar temperatura de Quente E2E' })).toBeEnabled();
});

test('comando recusado mostra a mensagem da API e os botões esperam a resposta', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  let responder: () => void = () => undefined;
  const espera = new Promise<void>((r) => (responder = r));
  await page.route(/\/casa-api\/v1\/ar-condicionado\/comando$/, async (route) => {
    await espera;
    await route.fulfill({ status: 400, json: { mensagem: 'O ar não aceitou esse comando' } });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });

  await comandos.getByRole('button', { name: 'Desligar' }).click();
  await expect(comandos.getByRole('button', { name: 'Desligar' })).toBeDisabled();
  await expect(comandos.getByRole('button', { name: 'Subir temperatura de Falso E2E' })).toBeDisabled();
  responder();
  await expect(comandos.getByText('O ar não aceitou esse comando')).toBeVisible();
  await expect(comandos.getByRole('button', { name: 'Desligar' })).toBeEnabled();
});

test('o cartão do ar mostra a ficha da etiqueta e o link do manual na LG', async ({ page }) => {
  await agoraFalso(page, [
    arFalso({ aparelho: 'climate.ar_condicionado_quarto', nome: 'Quarto Ficha' }),
    arFalso({ aparelho: 'climate.e2e_sem_ficha', nome: 'Sem Ficha' }),
  ]);
  await entrar(page);
  await page.goto('/ar-condicionado');

  const quarto = page.getByLabel('Situação de Quarto Ficha');
  await quarto.getByRole('button', { name: 'Detalhes' }).click();
  await expect(quarto.getByText('LG S4-Q12JA31C')).toBeVisible();
  await expect(quarto.getByText('12.000 BTU · só frio · Inmetro A, 22,8 kWh/mês · 6 A')).toBeVisible();
  const manual = quarto.getByRole('link', { name: 'Manual do usuário de Quarto Ficha (LG)' });
  await expect(manual).toHaveAttribute('href', 'https://gscs-b2c.lge.com/downloadFile?fileId=RGseEY9yPahx8xAR55IxA');
  await expect(manual).toHaveAttribute('target', '_blank');
  await expect(manual).toHaveAttribute('rel', 'noopener noreferrer');

  const semFicha = page.getByLabel('Situação de Sem Ficha');
  await semFicha.getByRole('button', { name: 'Detalhes' }).click();
  await expect(semFicha.getByRole('link', { name: /Manual/ })).toHaveCount(0);
});
