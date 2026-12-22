import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { simularPihole } from './piholeFalso';

const hojeIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

async function escolher(page: Page, campo: string, opcao: string) {
  await page.getByRole('combobox', { name: campo }).click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}

test('gestão financeira abre nas contas do mês e guarda a aba de análise no endereço', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-financeira');

  const abas = page.getByRole('tablist', { name: 'Partes da Gestão Financeira' });
  await expect(abas.getByRole('tab', { name: 'Contas do mês', selected: true })).toBeVisible();

  await abas.getByRole('tab', { name: 'Análise' }).click();
  await expect(page).toHaveURL(/aba=analise/);
  await page.reload();
  await expect(abas.getByRole('tab', { name: 'Análise', selected: true })).toBeVisible();
});

test('gestão de cartão aplica o filtro sem botão de buscar', async ({ page }) => {
  await entrar(page);
  await page.goto('/gestao-cartao');
  await expect(page.getByRole('button', { name: 'Buscar', exact: true })).toHaveCount(0);

  await escolher(page, 'Ano', '2031');
  await escolher(page, 'Mês', 'Fevereiro');
  await escolher(page, 'Pessoa', 'E2E COMPRADOR');
  await expect(page.getByText('TV E2E').first()).toBeVisible();
});

test('energia troca de mês pelas setas e guarda o mês no endereço', async ({ page }) => {
  await entrar(page);
  await page.goto('/energia?ano=2025&mes=12');
  await expect(page.getByRole('combobox', { name: 'Mês' })).toHaveText('Dezembro');

  await page.getByRole('button', { name: 'Próximo mês' }).click();
  await expect(page).toHaveURL(/ano=2026&mes=1(&|$)/);
  await expect(page.getByRole('combobox', { name: 'Mês' })).toHaveText('Janeiro');
});

test('comparativo da energia avisa o ano que não carregou', async ({ page }) => {
  await page.route(/\/v1\/geracao-solar\/\d{4}$/, (route) =>
    route.request().url().endsWith('/2025') ? route.fulfill({ status: 500, json: {} }) : route.fulfill({ json: [] }),
  );
  await entrar(page);
  await page.goto('/energia?ano=2026&mes=1');

  const comparativo = page.getByRole('region', { name: 'Comparativo entre anos' });
  await expect(comparativo.getByRole('alert')).toHaveText('Não foi possível carregar a geração de 2025.');
});

test('tarifa da energia é gravada na API e vale em outro aparelho', async ({ page }) => {
  let gravada: number | null = null;
  const corpos: unknown[] = [];
  await page.route(/\/v1\/geracao-solar\/tarifa$/, async (route) => {
    if (route.request().method() === 'PUT') {
      const corpo = route.request().postDataJSON() as { reaisPorKwh: number };
      corpos.push(corpo);
      gravada = corpo.reaisPorKwh;
    }
    await route.fulfill({ json: { reaisPorKwh: gravada } });
  });
  await entrar(page);
  await page.goto('/');

  await page.getByRole('button', { name: /^tarifa R\$/ }).click();
  const campo = page.getByLabel('Tarifa por kWh');
  await campo.fill('1,10');
  await campo.press('Enter');
  await expect.poll(() => corpos.at(-1)).toEqual({ reaisPorKwh: 1.1 });

  await page.evaluate(() => localStorage.removeItem('casa.dashboard.tarifaKwh'));
  await page.reload();
  await expect(page.getByRole('button', { name: /^tarifa R\$\s1,10$/ })).toBeVisible();
});

test('compromisso que se repete vai com a repetição e não tem caixinha de feito', async ({ page }) => {
  const hoje = hojeIso();
  const enviados: unknown[] = [];
  const semanal = {
    chave: `compromisso:c1:${hoje}`,
    tipo: 'COMPROMISSO',
    data: hoje,
    hora: '19:00:00',
    titulo: 'Aula de violão',
    detalhe: null,
    local: null,
    valor: null,
    concluido: false,
    compromissoId: 'c1',
    alerta: 'NO_DIA',
    link: '/agenda',
    dataFim: null,
    repeticao: 'SEMANAL',
    repeteDesde: hoje,
    repetirAte: null,
  };
  await page.route(/\/v1\/agenda\/compromissos$/, async (route) => {
    enviados.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, json: semanal });
  });
  await page.route(/\/v1\/agenda\?/, (route) => route.fulfill({ json: enviados.length ? [semanal] : [] }));
  await entrar(page);
  await page.goto('/agenda');

  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill('Aula de violão');
  await escolher(page, 'Repetir', 'Toda semana');
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();

  expect(enviados[0]).toMatchObject({
    titulo: 'Aula de violão',
    repeticao: 'SEMANAL',
    repetirAte: null,
    dataFim: null,
  });
  await page
    .getByRole('button', { name: /Aula de violão/ })
    .first()
    .click();
  const detalhes = page.getByRole('dialog', { name: 'Aula de violão' });
  await expect(detalhes.getByText('Repete toda semana')).toBeVisible();
  await expect(detalhes.getByRole('checkbox', { name: 'Feito' })).toHaveCount(0);
});

test('remover domínio do Pi-hole dá para desfazer', async ({ page }) => {
  await simularPihole(page);
  await entrar(page);
  await page.goto('/servidor?aba=pihole');

  const remover = page.getByRole('button', { name: 'Remover loja.exemplo.test' });
  await remover.click();
  await expect(remover).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await expect(remover).toBeVisible();
});

const VERDE_FORTE = 'rgb(28, 124, 54)';
const VERMELHO_FORTE = 'rgb(201, 29, 44)';

async function desligarBloqueio(page: Page) {
  await entrar(page);
  await page.goto('/servidor?aba=pihole');
  await page.getByRole('button', { name: 'Desligar', exact: true }).click();
  return page.locator('.MuiSnackbar-root').getByRole('alert');
}

test('mensagem rápida de sucesso tem fundo verde forte', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await simularPihole(page);
  const mensagem = await desligarBloqueio(page);
  await expect(mensagem).toHaveCSS('background-color', VERDE_FORTE);
});

test('mensagem rápida de erro tem fundo vermelho forte', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await simularPihole(page);
  await page.route(/\/pihole\/bloqueio$/, (rota) =>
    rota.fulfill({ status: 500, json: { mensagem: 'Erro simulado no teste' } }),
  );
  const mensagem = await desligarBloqueio(page);
  await expect(mensagem).toContainText('Erro simulado no teste');
  await expect(mensagem).toHaveCSS('background-color', VERMELHO_FORTE);
});

test('o eixo da potência da energia mostra os números inteiros', async ({ page }) => {
  const leituras = [0, 1500, 3500, 5500, 2500].map((valor, i) => ({ data: `2026-01-15T${8 + i * 2}:00:00`, valor }));
  await page.route(/\/v1\/geracao-solar\?/, (route) => route.fulfill({ json: { valores: leituras, geracao: 20 } }));
  await entrar(page);
  await page.goto('/energia');

  const curva = page.locator('section', { has: page.getByRole('heading', { name: 'Curva de potência' }) });
  const numeros = curva.locator('.recharts-cartesian-axis-tick-value').filter({ hasText: /W$/ });
  await expect(numeros.filter({ hasText: /kW$/ })).not.toHaveCount(0);
  const svg = (await curva.locator('svg.recharts-surface').first().boundingBox())!;
  for (const numero of await numeros.all())
    expect((await numero.boundingBox())!.x, (await numero.textContent()) ?? '').toBeGreaterThanOrEqual(svg.x);
});

for (const rota of ['/gestao-financeira', '/gestao-cartao'])
  test(`${rota}: a aba tocada assim que aparece continua aberta`, async ({ page }) => {
    await entrar(page);
    await page.addInitScript(() => {
      const observador = new MutationObserver(() => {
        const analise = [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find(
          (aba) => aba.textContent === 'Análise',
        );
        if (!analise) return;
        observador.disconnect();
        analise.click();
      });
      observador.observe(document, { childList: true, subtree: true });
    });
    await page.goto(rota);

    await expect(page.getByRole('tab', { name: 'Análise', selected: true })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('tab', { name: 'Análise', selected: true })).toBeVisible();
    await expect(page).toHaveURL(/[?&]ano=\d{4}/);
    await expect(page).toHaveURL(/[?&]mes=\d/);
    await expect(page).toHaveURL(/[?&]aba=analise/);
  });
