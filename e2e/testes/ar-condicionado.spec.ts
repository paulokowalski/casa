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
  await expect(quarto.getByText('1.169 W')).toBeVisible();
  await expect(quarto.getByText(/Hoje: .* kWh · R\$/)).toBeVisible();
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

  const abas = page.getByRole('tablist', { name: 'Aparelhos' });
  await expect(abas.getByRole('tab', { name: 'Todos' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Consumo por dia (kWh)')).toBeVisible();
  const ranking = page.getByRole('table', { name: 'Consumo por aparelho' });
  await expect(ranking.getByRole('row', { name: /Quarto E2E/ })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Percentual ligado por hora' })).toBeVisible();

  await abas.getByRole('tab', { name: 'Quarto E2E' }).click();
  await expect(page.getByText('Pico de potência')).toBeVisible();
  await expect(page.getByLabel('Pico de potência: 1.169 W')).toBeVisible();
  await expect(page.getByText('Potência ao longo do dia')).toBeVisible();
  await expect(page.getByText('Consumo acumulado no dia')).toBeVisible();
  await expect(page.getByText('Consumo por hora')).toBeVisible();
  await expect(page.getByText('Temperatura ajustada × ambiente')).toBeVisible();
  await expect(page.getByText('Consumo deste ar por dia')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Próximo dia' })).toBeDisabled();

  await page.getByRole('button', { name: 'Dia anterior' }).click();
  await expect(page.getByText('Sem leituras deste ar neste dia.')).toBeVisible();
  await page.getByRole('button', { name: 'Próximo dia' }).click();
  await expect(page.getByText('Potência ao longo do dia')).toBeVisible();

  await abas.getByRole('tab', { name: 'Sala E2E' }).click();
  await expect(abas.getByRole('tab', { name: 'Sala E2E' })).toHaveAttribute('aria-selected', 'true');
});

test('no celular as abas dos ares rolam para o lado', async ({ page, request }, info) => {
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
  const abas = page.getByRole('tablist', { name: 'Aparelhos' });
  const ultima = abas.getByRole('tab', { name: 'Ar com nome bem comprido 4' });
  await expect(ultima).not.toBeInViewport();
  await abas.hover();
  await page.mouse.wheel(3000, 0);
  await expect(ultima).toBeInViewport();
  await ultima.click();
  await expect(ultima).toHaveAttribute('aria-selected', 'true');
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
  await expect(cartao.getByText('pela temperatura (sem potência de referência)')).toBeVisible();

  await page.getByRole('tablist', { name: 'Aparelhos' }).getByRole('tab', { name: nome }).click();
  await page.getByLabel('Potência da etiqueta (W)').fill('4000');
  await page.getByRole('button', { name: 'Salvar etiqueta' }).click();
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

const agoraFalso = (page: Page, aparelhos: unknown[]) =>
  page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) => route.fulfill({ json: { aparelhos, alertas: [] } }));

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
    page.getByRole('region', { name: 'Todos os ares' }).getByText('Não foi possível carregar o uso por dia.'),
  ).toBeVisible();

  await page.unroute(/\/casa-api\/v1\/ar-condicionado\/dias\?/);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/horas\?/, falha);
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Todos os ares' }).getByText('Não foi possível carregar o uso por hora.'),
  ).toBeVisible();

  await page.unroute(/\/casa-api\/v1\/ar-condicionado$/);
  await agoraFalso(page, [arFalso()]);
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, falha);
  await page.reload();
  await page.getByRole('tablist', { name: 'Aparelhos' }).getByRole('tab', { name: 'Falso E2E' }).click();
  await expect(page.getByRole('region', { name: 'Hoje' }).getByText('Não foi possível carregar o dia.')).toBeVisible();
});

test('a resposta atrasada de outro dia não toma o lugar do dia escolhido', async ({ page, request }) => {
  const gravou = await request.post('/casa-api/v1/ar-condicionado', {
    headers: { 'X-API-KEY': process.env.E2E_API_KEY ?? '' },
    data: {
      aparelhos: [
        { aparelho: 'climate.e2e_atraso', nome: 'Atraso E2E', modo: 'cool', ajustado: 24, ambiente: 25, potencia: 900 },
      ],
    },
  });
  expect(gravou.status()).toBe(204);
  let atrasou = false;
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, async (route) => {
    const hoje = new Date().toLocaleDateString('sv-SE');
    if (new URL(route.request().url()).searchParams.get('data') === hoje) return route.continue();
    await new Promise((r) => setTimeout(r, 2500));
    atrasou = true;
    await route.fulfill({ json: { data: '2000-01-01', aparelhos: [] } });
  });
  await entrar(page);
  await page.goto('/ar-condicionado');
  await page.getByRole('tablist', { name: 'Aparelhos' }).getByRole('tab', { name: 'Atraso E2E' }).click();
  await expect(page.getByText('Potência ao longo do dia')).toBeVisible();

  await page.getByRole('button', { name: 'Dia anterior' }).click();
  await page.getByRole('button', { name: 'Próximo dia' }).click();
  await expect.poll(() => atrasou, { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(300);
  await expect(page.getByText('Sem leituras deste ar neste dia.')).toHaveCount(0);
  await expect(page.getByText('Potência ao longo do dia')).toBeVisible();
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
  await page.getByRole('tablist', { name: 'Aparelhos' }).getByRole('tab', { name: 'Falso E2E' }).click();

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
  await expect(quarto.getByText('LG S4-Q12JA31C')).toBeVisible();
  await expect(quarto.getByText('12.000 BTU · só frio · Inmetro A, 22,8 kWh/mês · 6 A')).toBeVisible();
  const manual = quarto.getByRole('link', { name: 'Manual do usuário de Quarto Ficha (LG)' });
  await expect(manual).toHaveAttribute('href', 'https://gscs-b2c.lge.com/downloadFile?fileId=RGseEY9yPahx8xAR55IxA');
  await expect(manual).toHaveAttribute('target', '_blank');
  await expect(manual).toHaveAttribute('rel', 'noopener noreferrer');

  await expect(page.getByLabel('Situação de Sem Ficha').getByRole('link', { name: /Manual/ })).toHaveCount(0);
});
