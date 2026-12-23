import { expect, test, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

async function marcar(page: Page, titulo: string) {
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill(titulo);
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();
}

/** O cartão do compromisso na programação (o clique abre os detalhes). */
const cartao = (page: Page, titulo: string) =>
  page.getByRole('region', { name: 'Programação' }).getByRole('button', { name: titulo });

async function excluirPelosDetalhes(page: Page, titulo: string) {
  await cartao(page, titulo).click();
  await page
    .getByRole('dialog', { name: titulo })
    .getByRole('button', { name: `Excluir ${titulo}` })
    .click();
}

test('marca um período de férias de uma vez e ele aparece em todos os dias', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda?visao=mes');

  const titulo = `Férias E2E ${unico()}`;
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await dialogo.getByLabel('O que é').fill(titulo);
  await dialogo.getByLabel('Vários dias (férias, viagem...)').check();
  await dialogo.getByLabel('Primeiro dia').fill('2030-07-01');
  await dialogo.getByLabel('Último dia').fill('2030-07-12');
  await expect(dialogo.getByText('12 dias')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Marcar' }).click();
  await expect(dialogo).toBeHidden();

  const calendario = page.getByRole('grid', { name: 'Calendário de julho de 2030' });
  for (const dia of ['1 de julho', '6 de julho', '12 de julho'])
    await expect(calendario.getByRole('gridcell', { name: new RegExp(`, ${dia}: .*${titulo}`) })).toBeVisible();
  await expect(calendario.getByRole('gridcell', { name: new RegExp(`, 13 de julho: .*${titulo}`) })).toHaveCount(0);

  await calendario
    .getByRole('gridcell', { name: new RegExp(`, 6 de julho: .*${titulo}`) })
    .getByRole('button', { name: titulo })
    .click();
  const detalhes = page.getByRole('dialog', { name: titulo });
  await expect(detalhes.getByText('01/07 a 12/07 (12 dias)')).toBeVisible();

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await detalhes.getByRole('button', { name: `Excluir ${titulo}` }).click();
  await expect(detalhes).toBeHidden();
  await expect(calendario.getByRole('gridcell', { name: new RegExp(titulo) })).toHaveCount(0);
  expect((await apagou).ok()).toBe(true);
});

test('troca entre mês, semana e programação pelo botão, e a escolha fica no endereço', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda');
  const titulo = `Visões E2E ${unico()}`;
  await marcar(page, titulo);

  // começa pela semana: a visão inicial (mês no computador, programação no celular) não muda o endereço
  const visao = page.getByRole('group', { name: 'Visão da agenda' });
  await visao.getByRole('button', { name: 'Semana' }).click();
  await expect(page).toHaveURL(/visao=semana/);
  await expect(page.getByRole('region', { name: 'Semana' }).getByRole('button', { name: titulo })).toBeVisible();

  await visao.getByRole('button', { name: 'Mês' }).click();
  await expect(page).toHaveURL(/visao=mes/);
  await expect(page.getByRole('grid', { name: /^Calendário de / })).toBeVisible();
  await expect(page.getByRole('gridcell', { name: new RegExp(titulo) })).toBeVisible();

  await visao.getByRole('button', { name: 'Programação' }).click();
  await expect(page).toHaveURL(/visao=programacao/);
  await expect(cartao(page, titulo)).toBeVisible();

  await page.reload();
  await expect(visao.getByRole('button', { name: 'Programação' })).toHaveAttribute('aria-pressed', 'true');

  await cartao(page, titulo).click();
  const detalhes = page.getByRole('dialog', { name: titulo });
  const marcou = page.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes('/compromissos/'));
  await detalhes.getByRole('checkbox', { name: 'Feito' }).check();
  expect((await marcou).ok()).toBe(true);
  await expect(detalhes.getByRole('checkbox', { name: 'Feito' })).toBeChecked();
  await expect(detalhes.getByText('feito', { exact: true })).toBeVisible();
  await detalhes.getByRole('button', { name: `Excluir ${titulo}` }).click();
  await expect(cartao(page, titulo)).toBeHidden();
});

test('excluir na agenda dá para desfazer, e sem desfazer o compromisso some de verdade', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda?visao=programacao');

  const titulo = `Desfazer E2E ${unico()}`;
  await marcar(page, titulo);

  await excluirPelosDetalhes(page, titulo);
  await expect(cartao(page, titulo)).toBeHidden();
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await expect(cartao(page, titulo)).toBeVisible();

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await excluirPelosDetalhes(page, titulo);
  await expect(cartao(page, titulo)).toBeHidden();
  expect((await apagou).ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Programação' })).toBeVisible();
  await expect(cartao(page, titulo)).toHaveCount(0);
});

test('o desfazer some junto com a exclusão, mesmo com o mouse em cima do aviso', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda?visao=programacao');

  const titulo = `Segura E2E ${unico()}`;
  await marcar(page, titulo);

  const apagou = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/compromissos/'));
  await excluirPelosDetalhes(page, titulo);
  const desfazer = page.getByRole('button', { name: 'Desfazer', exact: true });
  await desfazer.hover();
  expect((await apagou).ok()).toBe(true);
  await expect(desfazer).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Programação' })).toBeVisible();
  await expect(cartao(page, titulo)).toHaveCount(0);
});

test('erro ao excluir um compromisso não encurta o desfazer do seguinte', async ({ page }) => {
  await entrar(page);
  await page.goto('/agenda?visao=programacao');

  const primeiro = `Primeiro E2E ${unico()}`;
  const segundo = `Seguinte E2E ${unico()}`;
  await marcar(page, primeiro);
  await marcar(page, segundo);

  // toda exclusão dá erro: a do primeiro vai para a API quando o aviso do segundo toma o lugar dele
  await page.route('**/compromissos/**', (rota) =>
    rota.request().method() === 'DELETE'
      ? rota.fulfill({ status: 500, json: { mensagem: 'Erro simulado no teste' } })
      : rota.continue(),
  );
  await excluirPelosDetalhes(page, primeiro);
  await expect(cartao(page, primeiro)).toBeHidden();
  await excluirPelosDetalhes(page, segundo);

  // o primeiro volta, mas o aviso do segundo continua com o desfazer, e o erro espera a vez
  await expect(cartao(page, primeiro)).toBeVisible();
  const desfazer = page.getByRole('button', { name: 'Desfazer', exact: true });
  await expect(desfazer).toBeVisible();
  await expect(page.getByText('Erro simulado no teste')).toHaveCount(0);

  await desfazer.click();
  await expect(cartao(page, segundo)).toBeVisible();
  await expect(page.getByText('Erro simulado no teste')).toBeVisible();
});

// ---- Telas com a agenda falsa: data fixa (quinta, 10/12/2026) e itens inventados ----

const item = (campos: Record<string, unknown>) => ({
  chave: `C-${String(campos.titulo)}`,
  tipo: 'COMPROMISSO',
  hora: null,
  detalhe: null,
  local: null,
  valor: null,
  concluido: false,
  compromissoId: null,
  alerta: 'NO_DIA',
  link: '/agenda',
  dataFim: null,
  repeticao: 'NAO',
  ...campos,
});

const ITENS_FALSOS = [
  item({ titulo: 'Dentista falso', data: '2026-12-03', compromissoId: '901' }),
  item({ titulo: 'Reunião falsa', data: '2026-12-10', hora: '09:00:00', compromissoId: '902' }),
  item({ titulo: 'Conta de luz falsa', tipo: 'CONTA', data: '2026-12-15', link: '/gestao-financeira', valor: 120 }),
  item({ titulo: 'Evento do Google falso', tipo: 'GOOGLE', data: '2026-12-15', link: 'https://calendar.google.com/x' }),
  ...['A', 'B', 'C', 'D'].map((l) =>
    item({ titulo: `Tarefa ${l} falsa`, data: '2026-12-15', compromissoId: `91${l}` }),
  ),
];

async function agendaFalsa(page: Page) {
  await page.route(/\/v1\/agenda\?/, (route) => route.fulfill({ json: ITENS_FALSOS }));
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00-03:00'));
  await entrar(page);
}

const tituloDaVisao = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 }).first();

test('Anterior, Próximo e Hoje andam uma semana na visão Semana e 30 dias na Programação', async ({ page }) => {
  await agendaFalsa(page);
  await page.goto('/agenda?visao=semana');
  await expect(tituloDaVisao(page)).toHaveText('6 – 12 de dez. de 2026');
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(tituloDaVisao(page)).toHaveText('13 – 19 de dez. de 2026');
  await page.getByRole('button', { name: 'Anterior' }).click();
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(tituloDaVisao(page)).toHaveText('29 de nov. – 5 de dez. de 2026');
  await page.getByRole('button', { name: 'Hoje' }).click();
  await expect(tituloDaVisao(page)).toHaveText('6 – 12 de dez. de 2026');
  await expect(page).toHaveURL(/visao=semana/);

  await page.getByRole('group', { name: 'Visão da agenda' }).getByRole('button', { name: 'Programação' }).click();
  await expect(tituloDaVisao(page)).toHaveText('Dezembro de 2026');
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(tituloDaVisao(page)).toHaveText('Janeiro de 2027');
  await page.getByRole('button', { name: 'Hoje' }).click();
  await expect(tituloDaVisao(page)).toHaveText('Dezembro de 2026');
  await expect(cartao(page, 'Reunião falsa')).toBeVisible();
});

test('no mês, o número do dia e o "+N mais" abrem a programação a partir daquele dia', async ({ page }) => {
  await agendaFalsa(page);
  await page.goto('/agenda?visao=mes');
  const calendario = page.getByRole('grid', { name: 'Calendário de dezembro de 2026' });

  await calendario.getByRole('button', { name: 'Ver Quinta-feira, 3 de dezembro' }).click();
  await expect(page).toHaveURL(/visao=programacao/);
  await expect(cartao(page, 'Dentista falso')).toBeVisible();

  await page.getByRole('group', { name: 'Visão da agenda' }).getByRole('button', { name: 'Mês' }).click();
  await calendario
    .getByRole('gridcell', { name: /, 15 de dezembro:/ })
    .getByRole('button', { name: /^\+\d+ mais$/ })
    .click();
  await expect(page).toHaveURL(/visao=programacao/);
  await expect(cartao(page, 'Tarefa D falsa')).toBeVisible();
  // começa no dia 15: o que é antes dele não aparece
  await expect(cartao(page, 'Dentista falso')).toHaveCount(0);
  await expect(cartao(page, 'Reunião falsa')).toHaveCount(0);
});

test('item que não é compromisso próprio abre só para ver, com o link para a tela ou o Google', async ({ page }) => {
  await agendaFalsa(page);
  await page.goto('/agenda?visao=programacao');

  await cartao(page, 'Conta de luz falsa').click();
  const conta = page.getByRole('dialog', { name: 'Conta de luz falsa' });
  await expect(conta.getByRole('link', { name: 'Abrir', exact: true })).toHaveAttribute('href', '/gestao-financeira');
  await expect(conta.getByRole('button', { name: /^(Editar|Excluir) / })).toHaveCount(0);
  await expect(conta.getByLabel('Feito')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await cartao(page, 'Evento do Google falso').click();
  const google = page.getByRole('dialog', { name: 'Evento do Google falso' });
  const link = google.getByRole('link', { name: 'Abrir no Google' });
  await expect(link).toHaveAttribute('href', 'https://calendar.google.com/x');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(google.getByRole('button', { name: /^(Editar|Excluir) / })).toHaveCount(0);
});

test('"Feito" com erro na API volta a ficar desmarcado e mostra o erro', async ({ page }) => {
  await agendaFalsa(page);
  await page.route(/\/v1\/agenda\/compromissos\/902\/concluido/, (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/agenda?visao=programacao');

  await cartao(page, 'Reunião falsa').click();
  const feito = page.getByRole('dialog', { name: 'Reunião falsa' }).getByLabel('Feito');
  await expect(feito).not.toBeChecked();
  await feito.click();
  await expect(page.getByText('Não foi possível marcar o compromisso.')).toBeVisible();
  await expect(feito).not.toBeChecked();
});
