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

test('registro de consultas pagina de 20 em 20 sem a lista andar', async ({ page, isMobile }) => {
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
});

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
