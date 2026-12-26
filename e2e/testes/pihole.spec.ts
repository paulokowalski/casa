import { expect, test } from '@playwright/test';
import { entrar } from './apoio';
import { simularPihole } from './piholeFalso';

// sem a animação de contagem dos cartões, que mostra o número duas vezes enquanto conta
test.use({ reducedMotion: 'reduce' });

test('aba Pi-hole mostra a visão geral e pausa o bloqueio por 5 minutos', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  await expect(page.getByRole('tab', { name: 'Pi-hole', selected: true })).toBeVisible();
  await expect(page.getByText('48.210', { exact: true })).toBeVisible();
  await expect(page.getByText('17,9%', { exact: true })).toBeVisible();
  await expect(page.getByText('ligado', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mais bloqueados' })).toBeVisible();
  await expect(page.getByText('v6.6 → v6.7')).toBeVisible();

  await page.getByRole('button', { name: 'Pausar 5 min' }).click();

  await expect(page.getByText('pausado', { exact: true })).toBeVisible();
  await expect(page.getByText('volta a bloquear em 5 min')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ligar o bloqueio agora' })).toBeVisible();
  expect(pedidos.find((p) => p.metodo === 'PUT' && p.caminho === 'bloqueio')?.corpo).toEqual({
    ligado: false,
    segundos: 300,
  });

  // a leitura automática seguinte (a cada 2 s) não desfaz a pausa
  const resumosAntes = pedidos.filter((p) => p.caminho === 'resumo').length;
  await expect.poll(() => pedidos.filter((p) => p.caminho === 'resumo').length).toBeGreaterThan(resumosAntes);
  await expect(page.getByRole('button', { name: 'Ligar o bloqueio agora' })).toBeVisible();
});

test('desligar o bloqueio pede confirmação e só grava depois dela', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');
  const gravacoes = () => pedidos.filter((p) => p.metodo === 'PUT' && p.caminho === 'bloqueio');
  const desligar = page.getByRole('button', { name: 'Desligar', exact: true });
  const confirmacao = page.getByRole('dialog', { name: 'Desligar o bloqueio?' });

  await desligar.click();
  await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirmacao).toBeHidden();
  expect(gravacoes()).toHaveLength(0);

  await desligar.click();
  await expect(confirmacao).toContainText('sem bloqueio de anúncios até alguém ligar de novo');
  await confirmacao.getByRole('button', { name: 'Desligar' }).click();

  await expect(confirmacao).toBeHidden();
  await expect(page.getByRole('button', { name: 'Ligar o bloqueio agora' })).toBeVisible();
  expect(gravacoes().map((p) => p.corpo)).toEqual([{ ligado: false, segundos: null }]);
});

test('falha ao desligar o bloqueio fica na confirmação, e as outras ações continuam', async ({ page }) => {
  await simularPihole(page);
  await page.route(/\/v1\/servidor\/pihole\/bloqueio$/, (route) =>
    route.fulfill({ status: 503, json: { mensagem: 'O Pi-hole não respondeu' } }),
  );
  await page.route(/\/v1\/servidor\/pihole\/dns\/reiniciar$/, (route) =>
    route.fulfill({ json: { mensagem: 'DNS reiniciado no teste', saida: [] } }),
  );
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  await page.getByRole('button', { name: 'Desligar', exact: true }).click();
  const confirmacao = page.getByRole('dialog', { name: 'Desligar o bloqueio?' });
  await confirmacao.getByRole('button', { name: 'Desligar' }).click();
  await expect(confirmacao.getByRole('alert')).toHaveText('O Pi-hole não respondeu');
  await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('button', { name: 'Pausar 5 min' })).toBeEnabled();

  await page.getByRole('button', { name: 'Reiniciar DNS' }).click();
  const dns = page.getByRole('dialog', { name: 'Reiniciar o DNS?' });
  await expect(dns.getByRole('alert')).toHaveCount(0);
  await dns.getByRole('button', { name: 'Reiniciar' }).click();
  await expect(page.getByText('DNS reiniciado no teste')).toBeVisible();
});

test('lê o resumo e o ranking a cada 2 s e o que quase não muda só a cada 5 min', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');
  await expect(page.getByText('48.210', { exact: true })).toBeVisible();

  const quantos = (caminho: string) => pedidos.filter((p) => p.metodo === 'GET' && p.caminho === caminho).length;
  const antes = { resumo: quantos('resumo'), ranking: quantos('ranking') };
  await expect.poll(() => quantos('resumo')).toBeGreaterThan(antes.resumo);
  await expect.poll(() => quantos('ranking')).toBeGreaterThan(antes.ranking);
  for (const caminho of ['dominios', 'listas', 'aparelhos', 'sistema']) expect(quantos(caminho), caminho).toBe(1);
});

test('bloqueia um domínio do ranking e filtra o registro pelo domínio', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  await page.getByRole('button', { name: 'Bloquear: exemplo-video.test' }).click();
  const confirmar = page.getByRole('dialog', { name: 'Bloquear o domínio?' });
  await expect(confirmar).toContainText('exemplo-video.test passa a ser bloqueado');
  await confirmar.getByRole('button', { name: 'Bloquear' }).click();
  await expect(confirmar).toBeHidden();
  expect(pedidos.find((p) => p.metodo === 'POST' && p.caminho === 'dominios')?.corpo).toEqual({
    dominio: 'exemplo-video.test',
    tipo: 'BLOQUEADO',
    forma: 'EXATO',
  });

  await page.getByRole('button', { name: 'atualizacoes.exemplo.test', exact: true }).click();
  const registro = page.getByRole('region', { name: 'Consultas' });
  await expect(registro.getByLabel('Domínio', { exact: true })).toHaveValue('atualizacoes.exemplo.test');
  await expect
    .poll(() =>
      pedidos
        .filter((p) => p.caminho === 'consultas')
        .at(-1)
        ?.parametros.get('dominio'),
    )
    .toBe('atualizacoes.exemplo.test');
});

test('registro de consultas se atualiza sozinho mantendo o filtro', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  const registro = page.getByRole('region', { name: 'Consultas' });
  await registro.getByLabel('Domínio', { exact: true }).fill('exemplo-video.test');
  await registro.getByRole('button', { name: 'Buscar' }).click();
  const consultas = () => pedidos.filter((p) => p.caminho === 'consultas');
  await expect.poll(() => consultas().at(-1)?.parametros.get('dominio')).toBe('exemplo-video.test');

  // a leitura seguinte (a cada 2 s) vem sozinha e com o mesmo filtro
  const antes = consultas().length;
  await expect.poll(() => consultas().length).toBeGreaterThan(antes);
  expect(consultas().at(-1)?.parametros.get('dominio')).toBe('exemplo-video.test');
  await expect(registro.getByLabel('Domínio', { exact: true })).toHaveValue('exemplo-video.test');
});

test('registro de consultas não se atualiza sozinho fora da primeira página e volta na primeira', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  const registro = page.getByRole('region', { name: 'Consultas' });
  const consultas = () => pedidos.filter((p) => p.caminho === 'consultas');
  await expect(registro.getByText('1–20 de 45')).toBeVisible();
  await registro.getByRole('button', { name: 'Próxima página' }).click();
  await expect(registro.getByText('21–40 de 45')).toBeVisible();

  // passados mais de dois períodos, nenhum pedido novo e a lista continua na página 2
  const naPagina2 = consultas().length;
  await page.waitForTimeout(4_500);
  expect(consultas()).toHaveLength(naPagina2);
  await expect(registro.getByText('21–40 de 45')).toBeVisible();

  await registro.getByRole('button', { name: 'Página anterior' }).click();
  await expect(registro.getByText('1–20 de 45')).toBeVisible();
  const naPagina1 = consultas().length;
  await expect.poll(() => consultas().length).toBeGreaterThan(naPagina1);
  expect(consultas().at(-1)?.parametros.get('inicio')).toBe('0');
});

test('registro de consultas mostra o erro da atualização automática e mantém a lista', async ({ page }) => {
  await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  const registro = page.getByRole('region', { name: 'Consultas' });
  await expect(registro.getByText('1–20 de 45')).toBeVisible();
  // a partir daqui o Pi-hole falha (a rota mais nova vale sobre a do falso)
  await page.route(/\/v1\/servidor\/pihole\/consultas/, (route) =>
    route.fulfill({ status: 502, json: { mensagem: 'O Pi-hole não respondeu.' } }),
  );

  await expect(registro.getByText('O Pi-hole não respondeu.')).toBeVisible();
  await expect(registro.getByText('1–20 de 45')).toBeVisible();
});

test(
  'registro de consultas pagina de 20 em 20 sem a lista andar',
  { tag: '@computador' },
  async ({ page, isMobile }) => {
    const pedidos = await simularPihole(page);
    await entrar(page);
    await page.goto('/servidor?aba=pihole');

    const registro = page.getByRole('region', { name: 'Consultas' });
    await expect(registro.getByText('1–20 de 45')).toBeVisible();
    // no computador é uma tabela (cabeçalho + 20 linhas); no celular, um cartão por consulta
    if (isMobile) await expect(registro.getByRole('listitem')).toHaveCount(20);
    else await expect(registro.getByRole('row')).toHaveCount(21);

    await registro.getByRole('button', { name: 'Próxima página' }).click();

    await expect(registro.getByText('21–40 de 45')).toBeVisible();
    const ultimo = pedidos.filter((p) => p.caminho === 'consultas').at(-1);
    expect(ultimo?.parametros.get('inicio')).toBe('20');
    expect(ultimo?.parametros.get('quantidade')).toBe('20');
    expect(ultimo?.parametros.get('cursor')).toBe('1000');
  },
);

test('pausa o bloqueio pelo atalho do Início', async ({ page }) => {
  const pedidos = await simularPihole(page);
  await entrar(page);
  await page.goto('/');

  const atalho = page.getByRole('region', { name: 'Bloqueio de anúncios' });
  await expect(atalho.getByText('ligado', { exact: true })).toBeVisible();
  await atalho.getByRole('button', { name: 'Pausar 5 min' }).click();

  await expect(atalho.getByText('pausado · volta em 5 min')).toBeVisible();
  await expect(atalho.getByRole('button', { name: 'Ligar agora' })).toBeVisible();
  expect(pedidos.find((p) => p.metodo === 'PUT' && p.caminho === 'bloqueio')?.corpo).toEqual({
    ligado: false,
    segundos: 300,
  });
});
