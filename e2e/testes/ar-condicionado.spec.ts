import { expect, test, type Page, type Route } from '@playwright/test';
import { entrar } from './apoio';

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
  await expect(quarto.getByText(/Hoje: .* kWh · R\$/)).toBeVisible();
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
  await expect(consumo.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true');
  await expect(consumo.getByRole('group', { name: /^Consumo · últimos 12 meses: .* kWh$/ })).toBeVisible();
  await expect(
    consumo.getByRole('list', { name: 'Consumo por aparelho' }).getByRole('listitem', { name: 'Quarto E2E' }),
  ).toBeVisible();

  await consumo.getByRole('button', { name: 'Dia' }).click();
  await expect(consumo.getByRole('group', { name: /^Consumo · últimos 30 dias:/ })).toBeVisible();
  await consumo.getByRole('button', { name: 'Ano' }).click();
  await expect(consumo.getByRole('group', { name: /^Consumo · todos os anos:/ })).toBeVisible();
  // não há escolha entre consumo e uso: com kWh medido, a tela mostra o consumo
  await expect(consumo.getByRole('group', { name: 'Medida' })).toHaveCount(0);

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
  await aparelho.hover();
  await page.mouse.wheel(3000, 0);
  await expect(ultima).toBeInViewport();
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

const arFalso = (extra: Record<string, unknown> = {}) => ({
  aparelho: 'climate.e2e_falso',
  nome: 'Falso E2E',
  modo: 'cool',
  ligado: true,
  ajustado: 24,
  ambiente: 25,
  filtro: null,
  esforco: 'MEDIO',
  recebidoEm: '2026-12-14T15:00:00',
  desatualizado: false,
  desde: '2026-12-14T14:00:00',
  minutosLigadoHoje: 60,
  minutosNoMaximo: 0,
  potencia: 800,
  kwhHoje: 0.8,
  potenciaNominal: null,
  referencia: null,
  ...extra,
});

const agoraFalso = (page: Page, aparelhos: unknown[], alertas: unknown[] = []) =>
  page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) => route.fulfill({ json: { aparelhos, alertas } }));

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
  await expect(page.getByLabel('Situação de Falso E2E').getByText(/sem leitura recente/)).toBeVisible();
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
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, falha);
  await entrar(page);
  await page.goto('/ar-condicionado');
  await expect(
    page.getByRole('region', { name: 'Agora' }).getByText('Não foi possível ler os ares agora.'),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Consumo' }).getByText('Não foi possível carregar o uso por dia.'),
  ).toBeVisible();

  await page.unroute(/\/casa-api\/v1\/ar-condicionado\/dias\?/);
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

test('ar ligado desliga e toques seguidos em + somam a partir do último enviado', async ({ page }) => {
  let leituras = 0;
  await page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) => {
    leituras++;
    return route.fulfill({ json: { aparelhos: [arFalso({ ajustado: 24 })], alertas: [] } });
  });
  const enviados = await comandosFalsos(page);
  await entrar(page);
  await page.goto('/ar-condicionado');
  const comandos = page.getByRole('group', { name: 'Comandos de Falso E2E' });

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
  await page.getByRole('button', { name: 'Baixar temperatura de Frio E2E' }).click();
  await expect.poll(() => enviados.length).toBe(2);
  await page.getByRole('button', { name: 'Subir temperatura de Quente E2E' }).click();
  await expect
    .poll(() => enviados)
    .toEqual([
      { aparelho: 'climate.e2e_falso', acao: 'TEMPERATURA', temperatura: 25 },
      { aparelho: 'climate.e2e_frio', acao: 'TEMPERATURA', temperatura: 16 },
      { aparelho: 'climate.e2e_quente', acao: 'TEMPERATURA', temperatura: 30 },
    ]);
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

test('por mês e ano lê o histórico ano a ano, do atual para trás, até um ano sem leitura', async ({ page }) => {
  const ano = new Date().getFullYear();
  const pedidos: string[] = [];
  const resumo = (data: string, kwh: number) => ({
    data,
    aparelho: 'climate.e2e_falso',
    nome: 'Falso E2E',
    minutosLigado: 120,
    minutosNoMaximo: 0,
    minutosComDados: 1440,
    menorAjustado: null,
    maiorAmbiente: null,
    kwh,
  });
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const url = new URL(route.request().url());
    const de = url.searchParams.get('de') ?? '';
    if (!de.endsWith('-01-01')) return route.fulfill({ json: [] });
    pedidos.push(`${de}..${url.searchParams.get('ate')}`);
    const doAno = Number(de.slice(0, 4));
    return route.fulfill({ json: doAno >= ano - 1 ? [resumo(`${doAno}-03-10`, 10)] : [] });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');

  const consumo = page.getByRole('region', { name: 'Consumo' });
  await consumo.getByRole('button', { name: 'Ano' }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · todos os anos: 20 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Média por ano: 10 kWh' })).toBeVisible();
  expect(pedidos).toEqual([
    `${ano}-01-01..${ano}-12-31`,
    `${ano - 1}-01-01..${ano - 1}-12-31`,
    `${ano - 2}-01-01..${ano - 2}-12-31`,
  ]);
});

test('o ar sem kWh medido mostra o uso, mesmo com outro ar medindo kWh', async ({ page }) => {
  await agoraFalso(page, [
    arFalso({ potencia: null, kwhHoje: null }),
    arFalso({ aparelho: 'climate.e2e_medido', nome: 'Medido E2E' }),
  ]);
  const ano = String(new Date().getFullYear());
  const dia = (aparelho: string, nome: string, kwh: number | null) => ({
    data: `${ano}-01-05`,
    aparelho,
    nome,
    minutosLigado: 90,
    minutosNoMaximo: 0,
    minutosComDados: 1440,
    menorAjustado: null,
    maiorAmbiente: null,
    kwh,
  });
  // os anos anteriores vêm vazios: a leitura ano a ano para no primeiro
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) =>
    route.fulfill({
      json: (new URL(route.request().url()).searchParams.get('de') ?? '').startsWith(ano)
        ? [dia('climate.e2e_falso', 'Falso E2E', null), dia('climate.e2e_medido', 'Medido E2E', 2)]
        : [],
    }),
  );
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  const aparelho = consumo.getByRole('group', { name: 'Aparelho' });
  await expect(consumo.getByRole('group', { name: /^Consumo · últimos 12 meses: 2 kWh$/ })).toBeVisible();

  await aparelho.getByRole('button', { name: 'Falso E2E' }).click();
  await expect(consumo.getByRole('group', { name: /^Uso · últimos 12 meses: 1,5 h$/ })).toBeVisible();
  await expect(consumo.getByText('Sem histórico ainda.')).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Medido E2E' }).click();
  await expect(consumo.getByRole('group', { name: /^Consumo · últimos 12 meses: 2 kWh$/ })).toBeVisible();
  await expect(page.getByLabel('Situação de Falso E2E').getByText('Hoje: 1h')).toBeVisible();
  await expect(page.getByLabel('Situação de Falso E2E').getByRole('group', { name: 'Potência agora' })).toHaveCount(0);
  await expect(page.getByLabel('Situação de Medido E2E').getByRole('group', { name: 'Potência agora' })).toHaveText(
    /800 W/,
  );
});

const resumoDoDia = (aparelho: string, minutosLigado: number, kwh: number | null) => ({
  data: '2026-12-14',
  aparelho,
  nome: aparelho,
  minutosLigado,
  minutosNoMaximo: 2,
  minutosComDados: 3,
  menorAjustado: 23,
  maiorAmbiente: 26,
  kwh,
});
const pontosDoDia = (ws: (number | null)[]) =>
  ws.map((potencia, i) => ({ horario: `10:0${i}`, potencia, ligado: 1, ajustado: 23, ambiente: 25 + i }));

test('a aba de cada ar mostra os números do dia e os gráficos de potência, consumo por hora e temperatura', async ({
  page,
}) => {
  await agoraFalso(page, [arFalso(), arFalso({ aparelho: 'climate.e2e_outro', nome: 'Outro E2E' })]);
  const datas: string[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => {
    datas.push(new URL(route.request().url()).searchParams.get('data') ?? '');
    return route.fulfill({
      json: {
        data: '2026-12-14',
        aparelhos: [
          {
            resumo: resumoDoDia('climate.e2e_falso', 3, 1.5),
            noMaximo: [{ inicio: '2026-12-14T10:01:00', fim: '2026-12-14T10:03:00', minutos: 2 }],
            pontos: pontosDoDia([800, null, 1250]),
          },
          { resumo: resumoDoDia('climate.e2e_outro', 1, null), noMaximo: [], pontos: pontosDoDia([null]) },
        ],
      },
    });
  });
  await page.route(/\/v1\/geracao-solar\/tarifa$/, (route) => route.fulfill({ json: { reaisPorKwh: 1 } }));
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  const aparelho = consumo.getByRole('group', { name: 'Aparelho' });
  // em Todos não há um dia de um ar só para mostrar
  await expect(consumo.getByRole('group', { name: 'Dia do ar hoje' })).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Falso E2E' }).click();
  const dia = consumo.getByRole('group', { name: 'Dia do ar hoje' });
  await expect(dia.getByRole('group', { name: 'Consumo: 1,5 kWh' })).toContainText('R$');
  await expect(dia.getByRole('group', { name: 'Pico de potência: 1.250 W' })).toBeVisible();
  await expect(dia.getByRole('group', { name: 'Potência média ligado: 1.025 W' })).toBeVisible();
  await expect(dia.getByRole('group', { name: /^Ligado: / })).toContainText('no máximo');
  await expect(dia.getByRole('img', { name: 'Potência' })).toBeVisible();
  await expect(dia.getByRole('img', { name: 'Consumo por hora' })).toBeVisible();
  await expect(dia.getByRole('img', { name: 'Temperatura ajustada × ambiente' })).toBeVisible();
  await expect(dia.getByText(/faixas vermelhas = compressor no máximo/)).toHaveCount(2);
  expect(datas[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  // um ar só: sem a lista de quem mais consome, que teria um item de 100%
  await expect(consumo.getByRole('list', { name: 'Consumo por aparelho' })).toHaveCount(0);

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(dia.getByRole('group', { name: 'Pico de potência: —' })).toBeVisible();
  await expect(dia.getByRole('img', { name: 'Potência' })).toHaveCount(0);
  await expect(dia.getByRole('img', { name: 'Consumo por hora' })).toHaveCount(0);
  await expect(dia.getByRole('img', { name: 'Temperatura ajustada × ambiente' })).toBeVisible();
  await expect(dia.getByText(/faixas vermelhas/)).toHaveCount(0);
});

test('as setas do dia do ar trocam o dia e não passam de hoje', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const datas: string[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => {
    datas.push(new URL(route.request().url()).searchParams.get('data') ?? '');
    return route.fulfill({ json: { data: datas.at(-1), aparelhos: [] } });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  await consumo.getByRole('group', { name: 'Aparelho' }).getByRole('button', { name: 'Falso E2E' }).click();
  await expect(consumo.getByText('Sem leituras deste ar hoje.')).toBeVisible();
  await expect(consumo.getByRole('button', { name: 'Próximo dia' })).toBeDisabled();

  await consumo.getByRole('button', { name: 'Dia anterior' }).click();
  const hoje = datas[0];
  const ontem = new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, Number(hoje.slice(8, 10)) - 1);
  const ontemBR = ontem.toLocaleDateString('pt-BR');
  await expect(consumo.getByText(`Sem leituras deste ar em ${ontemBR}.`)).toBeVisible();
  await expect(consumo.getByRole('heading', { name: ontemBR })).toBeVisible();
  expect(datas.at(-1)).not.toBe(hoje);

  await consumo.getByRole('button', { name: 'Próximo dia' }).click();
  await expect(consumo.getByText('Sem leituras deste ar hoje.')).toBeVisible();
  expect(datas.at(-1)).toBe(hoje);
});

test('a resposta atrasada de outro dia não toma o lugar do dia escolhido', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  let atrasou = false;
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, async (route) => {
    const hoje = new Date().toLocaleDateString('sv-SE');
    const data = new URL(route.request().url()).searchParams.get('data');
    if (data === hoje)
      return route.fulfill({
        json: {
          data,
          aparelhos: [{ resumo: resumoDoDia('climate.e2e_falso', 3, 1.5), noMaximo: [], pontos: pontosDoDia([900]) }],
        },
      });
    await new Promise((r) => setTimeout(r, 2500));
    atrasou = true;
    await route.fulfill({ json: { data, aparelhos: [] } });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  await consumo.getByRole('group', { name: 'Aparelho' }).getByRole('button', { name: 'Falso E2E' }).click();
  const dia = consumo.getByRole('group', { name: 'Dia do ar hoje' });
  await expect(dia.getByRole('group', { name: 'Pico de potência: 900 W' })).toBeVisible();

  await consumo.getByRole('button', { name: 'Dia anterior' }).click();
  await consumo.getByRole('button', { name: 'Próximo dia' }).click();
  await expect.poll(() => atrasou, { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(300);
  await expect(consumo.getByText(/^Sem leituras deste ar/)).toHaveCount(0);
  await expect(dia.getByRole('group', { name: 'Pico de potência: 900 W' })).toBeVisible();
});

test('falha ao ler o dia do ar mostra o aviso na aba do ar', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => route.fulfill({ status: 500, body: '' }));
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  await consumo.getByRole('group', { name: 'Aparelho' }).getByRole('button', { name: 'Falso E2E' }).click();
  await expect(consumo.getByText('Não foi possível carregar o dia do ar.')).toBeVisible();
});

const diaMedido = (data: string, aparelho: string, kwh: number) => ({ ...resumoDoDia(aparelho, 60, kwh), data });
const QUARTA_16_DE_DEZEMBRO = new Date('2026-12-16T12:00:00-03:00');

test('o consumo de hoje, da semana e do mês soma os ares em Todos e é individual na aba de cada ar', async ({
  page,
}) => {
  await page.clock.setFixedTime(QUARTA_16_DE_DEZEMBRO);
  await agoraFalso(page, [arFalso(), arFalso({ aparelho: 'climate.e2e_outro', nome: 'Outro E2E' })]);
  await page.route(/\/v1\/geracao-solar\/tarifa$/, (route) => route.fulfill({ json: { reaisPorKwh: 1 } }));
  const medidos = [
    diaMedido('2026-11-16', 'climate.e2e_falso', 50),
    diaMedido('2026-12-01', 'climate.e2e_falso', 10),
    diaMedido('2026-12-14', 'climate.e2e_outro', 2),
    diaMedido('2026-12-16', 'climate.e2e_falso', 1),
    diaMedido('2026-12-16', 'climate.e2e_outro', 0.5),
  ];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const de = params.get('de') ?? '';
    const ate = params.get('ate') ?? '';
    return route.fulfill({ json: medidos.filter((d) => d.data >= de && d.data <= ate) });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  const aparelho = consumo.getByRole('group', { name: 'Aparelho' });

  await expect(consumo.getByRole('group', { name: 'Hoje: 1,5 kWh' })).toContainText(/R\$\s1,50/);
  await expect(consumo.getByRole('group', { name: 'Esta semana: 3,5 kWh' })).toContainText(/R\$\s3,50/);
  await expect(consumo.getByRole('group', { name: 'Este mês: 13,5 kWh' })).toContainText(/R\$\s13,50/);

  await aparelho.getByRole('button', { name: 'Outro E2E' }).click();
  await expect(consumo.getByRole('group', { name: 'Hoje: 0,5 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Esta semana: 2,5 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Este mês: 2,5 kWh' })).toBeVisible();

  await aparelho.getByRole('button', { name: 'Todos' }).click();
  await consumo.getByRole('button', { name: 'Dia', exact: true }).click();
  await expect(consumo.getByRole('group', { name: 'Consumo · últimos 30 dias: 13,5 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Hoje: 1,5 kWh' })).toBeVisible();
});

test('sem kWh medido os números de hoje, da semana e do mês mostram traço, sem custo', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => route.fulfill({ json: [] }));
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  for (const rotulo of ['Hoje', 'Esta semana', 'Este mês']) {
    const numero = consumo.getByRole('group', { name: `${rotulo}: —` });
    await expect(numero).toBeVisible();
    await expect(numero).not.toContainText('R$');
  }
});

test('falha só na leitura dos últimos dias avisa no Consumo e mantém o gráfico do mês', async ({ page }) => {
  await agoraFalso(page, [arFalso()]);
  const ano = String(new Date().getFullYear());
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.get('ate')?.endsWith('-12-31') || !params.get('de')?.endsWith('-01-01'))
      return route.fulfill({ status: 500, body: '' });
    return route.fulfill({
      json: params.get('de')?.startsWith(ano) ? [diaMedido(`${ano}-01-05`, 'climate.e2e_falso', 2)] : [],
    });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  await expect(consumo.getByText('Não foi possível carregar o uso por dia.')).toBeVisible();
  await expect(consumo.getByRole('group', { name: 'Consumo · últimos 12 meses: 2 kWh' })).toBeVisible();
  await expect(consumo.getByRole('group', { name: /^Hoje: / })).toHaveCount(0);
});

test('cada barra do gráfico mostra o somatório dos ares e o quadro da barra traz o Total', async ({ page }) => {
  await page.clock.setFixedTime(QUARTA_16_DE_DEZEMBRO);
  await agoraFalso(page, [arFalso(), arFalso({ aparelho: 'climate.e2e_outro', nome: 'Outro E2E' })]);
  await page.route(/\/v1\/geracao-solar\/tarifa$/, (route) => route.fulfill({ json: { reaisPorKwh: 1 } }));
  const medidos = [
    diaMedido('2026-11-20', 'climate.e2e_falso', 4),
    diaMedido('2026-12-14', 'climate.e2e_falso', 10),
    diaMedido('2026-12-14', 'climate.e2e_outro', 2.5),
  ];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const de = params.get('de') ?? '';
    const ate = params.get('ate') ?? '';
    return route.fulfill({ json: medidos.filter((d) => d.data >= de && d.data <= ate) });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  const grafico = consumo.getByRole('group', { name: 'Gráfico do consumo' });
  const totais = grafico.locator('.recharts-label-list text');

  await expect(totais.filter({ hasText: /^12,5$/ })).toBeVisible();
  await expect(totais.filter({ hasText: /^4$/ })).toBeVisible();

  await grafico.scrollIntoViewIfNeeded();
  const area = await grafico.locator('.recharts-cartesian-grid').boundingBox();
  if (!area) throw new Error('gráfico sem área');
  await page.mouse.move(area.x + area.width - 6, area.y + area.height / 2);
  await expect(grafico.getByText(/^Total/)).toBeVisible();
  await expect(grafico.getByText(/12,5 kWh · R\$\s12,50/)).toBeVisible();

  await consumo.getByRole('group', { name: 'Aparelho' }).getByRole('button', { name: 'Outro E2E' }).click();
  await expect(totais.filter({ hasText: /^2,5$/ })).toBeVisible();
  await expect(totais.filter({ hasText: /^12,5$/ })).toHaveCount(0);
  await expect(grafico.getByText(/^Total/)).toHaveCount(0);
});

test('os somatórios das barras não se sobrepõem e no celular os 30 dias ficam sem eles', async ({ page }, info) => {
  await page.clock.setFixedTime(QUARTA_16_DE_DEZEMBRO);
  await agoraFalso(page, [arFalso()]);
  const meses = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-02`);
  const dias = Array.from({ length: 30 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 17 + i, 12)).toISOString().slice(0, 10),
  );
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const de = new URL(route.request().url()).searchParams.get('de') ?? '';
    if (de === '2026-01-01') return route.fulfill({ json: meses.map((d) => diaMedido(d, 'climate.e2e_falso', 288)) });
    if (de.endsWith('-01-01')) return route.fulfill({ json: [] });
    return route.fulfill({ json: dias.map((d) => diaMedido(d, 'climate.e2e_falso', 28.8)) });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  const consumo = page.getByRole('region', { name: 'Consumo' });
  const totais = consumo.getByRole('group', { name: 'Gráfico do consumo' }).locator('.recharts-label-list text');
  const semSobreposicao = async () => {
    const caixas = await totais.evaluateAll((textos) =>
      textos.map((t) => t.getBoundingClientRect()).map(({ left, right }) => ({ left, right })),
    );
    const emOrdem = [...caixas].sort((a, b) => a.left - b.left);
    return emOrdem.every((caixa, i) => i === 0 || caixa.left >= emOrdem[i - 1].right);
  };

  await expect(totais).toHaveText(meses.map(() => '288'));
  expect(await semSobreposicao()).toBe(true);

  await consumo.getByRole('button', { name: 'Dia', exact: true }).click();
  await expect(totais).toHaveText(dias.map(() => '28,8'));
  if (info.project.name === 'celular') {
    await expect(totais.first()).toBeHidden();
    return;
  }
  await expect(totais.first()).toBeVisible();
  expect(await semSobreposicao()).toBe(true);
});
