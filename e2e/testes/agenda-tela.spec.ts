import { expect, test, type Page, type Route } from '@playwright/test';
import { entrar, sairEVoltar } from './apoio';

const HOJE = '2026-12-10';
const ITENS = /\/v1\/agenda\?/;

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

const meu = (titulo: string, data: string, campos: Record<string, unknown> = {}) =>
  item({ titulo, data, compromissoId: `id-${titulo}`, ...campos });
const conta = (titulo: string, data: string) =>
  item({ titulo, data, tipo: 'CONTA', valor: 120, link: '/gestao-financeira' });

async function entrarNoDia(page: Page) {
  await page.clock.setFixedTime(new Date(`${HOJE}T10:00:00-03:00`));
  await entrar(page);
}

async function abrir(page: Page, rota: string, itens: object[]) {
  await page.route(ITENS, (r) => r.fulfill({ json: itens }));
  await entrarNoDia(page);
  await page.goto(rota);
}

const programacao = (page: Page) => page.getByRole('region', { name: 'Programação' });
const paraTras = (page: Page) => page.getByRole('region', { name: 'Ficou para trás' });
const tipos = (page: Page) => page.getByRole('group', { name: 'Tipos mostrados' });
const visao = (page: Page, nome: string) =>
  page.getByRole('group', { name: 'Visão da agenda' }).getByRole('button', { name: nome });
const cabecalho = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 }).first();
const comecaEm = (r: Route, de: string) => new URL(r.request().url()).searchParams.get('de') === de;

async function escolherRepeticao(page: Page, nome: string) {
  await page.getByRole('combobox', { name: 'Repetir' }).click();
  await page.getByRole('option', { name: nome }).click();
}

test('evento do Google de vários dias aparece em todos os dias como dia todo', async ({ page }) => {
  await abrir(page, '/agenda?visao=mes', [
    item({
      titulo: 'Viagem falsa',
      tipo: 'GOOGLE',
      data: '2026-12-08',
      hora: '22:00:00',
      dataFim: '2026-12-12',
      link: 'https://calendar.google.com/x',
    }),
  ]);
  const calendario = page.getByRole('grid', { name: 'Calendário de dezembro de 2026' });
  for (const dia of [8, 10, 12])
    await expect(calendario.getByRole('gridcell', { name: `, ${dia} de dezembro: Viagem falsa` })).toBeVisible();
  await expect(calendario.getByRole('gridcell', { name: /13 de dezembro: / })).toHaveCount(0);

  await visao(page, 'Semana').click();
  const semana = page.getByRole('region', { name: 'Semana' });
  await expect(semana.getByRole('button', { name: 'Viagem falsa', exact: true })).toHaveCount(5);
  await expect(semana.getByRole('button', { name: /22:00/ })).toHaveCount(0);

  await visao(page, 'Programação').click();
  await programacao(page)
    .getByRole('button', { name: /Viagem falsa/ })
    .first()
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Viagem falsa' }).getByText('08/12 a 12/12 (5 dias) · começa às 22:00'),
  ).toBeVisible();
});

test('enquanto carrega a agenda diz que está carregando, sem "Nada marcado hoje"', async ({ page }) => {
  let liberar = () => {};
  const espera = new Promise<void>((resolver) => (liberar = resolver));
  await page.route(ITENS, async (r) => {
    await espera;
    await r.fulfill({ json: [] });
  });
  await entrarNoDia(page);
  await page.goto('/agenda?visao=programacao');
  await expect(page.getByRole('status', { name: 'Carregando a agenda' })).toBeVisible();
  await expect(page.getByText(/Nada marcado/)).toHaveCount(0);
  await visao(page, 'Mês').click();
  await expect(page.getByRole('progressbar', { name: 'Carregando a agenda' })).toBeVisible();
  await visao(page, 'Programação').click();

  liberar();
  await expect(page.getByText('Nada marcado hoje.')).toBeVisible();
  await expect(page.getByRole('status', { name: 'Carregando a agenda' })).toHaveCount(0);
});

test('se a agenda não carrega, mostra só o erro, e "Tentar de novo" resolve', async ({ page }) => {
  let falha = true;
  await page.route(ITENS, (r) => (falha ? r.fulfill({ status: 500, json: {} }) : r.fulfill({ json: [] })));
  await entrarNoDia(page);
  await page.goto('/agenda?visao=programacao');
  await expect(page.getByText('Não foi possível carregar a agenda.')).toBeVisible();
  await expect(programacao(page)).toHaveCount(0);
  await expect(page.getByText(/Nada marcado/)).toHaveCount(0);
  await expect(page.getByRole('status', { name: 'Carregando a agenda' })).toHaveCount(0);

  falha = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Nada marcado hoje.')).toBeVisible();
  await expect(page.getByText('Não foi possível carregar a agenda.')).toHaveCount(0);
});

test('trocar de semana não mostra os itens da anterior nem a resposta atrasada', async ({ page }) => {
  const segurados: Route[] = [];
  await page.route(ITENS, (r) => {
    if (comecaEm(r, '2026-12-13')) {
      segurados.push(r);
      return;
    }
    const terceira = comecaEm(r, '2026-12-20');
    return r.fulfill({ json: [terceira ? meu('Da terceira', '2026-12-22') : meu('Da primeira', '2026-12-08')] });
  });
  await entrarNoDia(page);
  await page.goto('/agenda?visao=semana');
  const semana = page.getByRole('region', { name: 'Semana' });
  await expect(semana.getByRole('button', { name: 'Da primeira' })).toBeVisible();

  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByRole('progressbar', { name: 'Carregando a agenda' })).toBeVisible();
  await expect(semana.getByRole('button', { name: 'Da primeira' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(semana.getByRole('button', { name: 'Da terceira' })).toBeVisible();
  expect(segurados).toHaveLength(1);
  await segurados[0].fulfill({ json: [meu('Atrasada', '2026-12-22')] });
  await page.waitForTimeout(300);
  await expect(semana.getByRole('button', { name: 'Da terceira' })).toBeVisible();
  await expect(semana.getByRole('button', { name: 'Atrasada' })).toHaveCount(0);
});

test('o que ficou para trás aparece no topo da programação e some ao marcar como feito, também do sino', async ({
  page,
}) => {
  const dentista = meu('Dentista falso', '2026-12-03', { hora: '09:00:00' });
  await abrir(page, '/agenda?visao=programacao', [
    dentista,
    meu('Faz trinta dias', '2026-11-10'),
    meu('Faz trinta e um', '2026-11-09'),
    meu('Curso falso', '2026-11-01', { dataFim: '2026-12-05' }),
    meu('Aula semanal', '2026-12-03', { repeticao: 'SEMANAL' }),
    meu('Já feito', '2026-12-04', { concluido: true }),
    conta('Conta antiga', '2026-12-05'),
    meu('Reunião de hoje', HOJE, { hora: '15:00:00' }),
  ]);
  await page.route(/\/compromissos\/.*\/concluido$/, (r) => {
    dentista.concluido = true;
    return r.fulfill({ json: dentista });
  });
  const grupo = paraTras(page);
  await expect(grupo.getByRole('button')).toHaveText([/Faz trinta dias/, /Dentista falso/, /Curso falso/]);
  await expect(grupo.getByRole('button', { name: /Dentista falso/ })).toContainText('03/12 · há 7 dias');
  await expect(grupo.getByRole('button', { name: /Curso falso/ })).toContainText('terminou há 5 dias');
  await expect(programacao(page).getByText('Conta antiga')).toHaveCount(0);
  await page.screenshot({ path: `e2e/.saida/agenda-para-tras-${test.info().project.name}.png` });

  await grupo.getByRole('button', { name: /Dentista falso/ }).click();
  const feito = page.getByRole('dialog', { name: 'Dentista falso' }).getByRole('checkbox', { name: 'Feito' });
  await feito.check();
  await expect(feito).toBeChecked();
  await page.getByRole('dialog', { name: 'Dentista falso' }).getByRole('button', { name: 'Fechar' }).click();
  await expect(grupo.getByRole('button', { name: /Dentista falso/ })).toHaveCount(0);

  await page.getByRole('button', { name: /^Alertas/ }).click();
  await expect(
    page
      .getByRole('dialog', { name: 'Alertas' })
      .getByRole('button', { name: /2 compromissos passaram sem marcar como feito/ }),
  ).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(cabecalho(page)).toHaveText('Janeiro de 2027');
  await expect(grupo).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoje', exact: true }).click();
  await expect(grupo).toBeVisible();
  await visao(page, 'Mês').click();
  await expect(grupo).toHaveCount(0);
});

test('começando num dia passado, o que já está na lista não se repete em "Ficou para trás"', async ({ page }) => {
  await abrir(page, '/agenda?visao=mes', [meu('Do dia três', '2026-12-03'), meu('Do dia um', '2026-12-01')]);
  await page.getByRole('button', { name: 'Ver Quinta-feira, 3 de dezembro' }).click();
  await expect(programacao(page).getByRole('button', { name: /Do dia três/ })).toHaveCount(1);
  await expect(paraTras(page).getByRole('button')).toHaveText([/Do dia um/]);
});

test('o aviso do sino abre a programação de hoje, mesmo já na Agenda em outro mês e com filtro', async ({ page }) => {
  await abrir(page, '/agenda?visao=mes&ocultar=COMPROMISSO', [meu('Dentista falso', '2026-12-03')]);
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(cabecalho(page)).toHaveText('Janeiro de 2027');

  await page.getByRole('button', { name: /^Alertas/ }).click();
  await page
    .getByRole('dialog', { name: 'Alertas' })
    .getByRole('button', { name: /sem marcar como feito/ })
    .click();
  await expect(cabecalho(page)).toHaveText('Dezembro de 2026');
  await expect(paraTras(page).getByRole('button', { name: /Dentista falso/ })).toBeVisible();
  await expect(page).toHaveURL(/\/agenda\?visao=programacao$/);
});

test('editar o que se repete mantém o mês; de um dia só vai para a data salva', async ({ page }) => {
  const aula = meu('Aula falsa', '2027-01-07', { repeticao: 'SEMANAL', repeteDesde: '2026-09-03' });
  const exame = meu('Exame falso', '2027-01-12');
  await abrir(page, '/agenda?visao=mes', [aula, exame]);
  await page.route(/\/v1\/agenda\/compromissos\/id-/, (r) => {
    const original = r.request().url().includes('Aula') ? { ...aula, data: '2026-09-03' } : exame;
    const corpo = r.request().method() === 'PUT' ? (r.request().postDataJSON() as object) : {};
    return r.fulfill({ json: { ...original, ...corpo } });
  });
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(cabecalho(page)).toHaveText('Janeiro de 2027');

  const editar = async (titulo: string) => {
    await page.getByRole('grid').getByRole('button', { name: titulo }).first().click();
    await page.getByRole('button', { name: `Editar ${titulo}` }).click();
    return page.getByRole('dialog', { name: 'Editar compromisso' });
  };
  const daAula = await editar('Aula falsa');
  await daAula.getByLabel('Local').fill('Sala 2');
  await daAula.getByRole('button', { name: 'Salvar' }).click();
  await expect(daAula).toBeHidden();
  await expect(cabecalho(page)).toHaveText('Janeiro de 2027');

  const doExame = await editar('Exame falso');
  await doExame.getByLabel('Data').fill('2027-03-15');
  await doExame.getByRole('button', { name: 'Salvar' }).click();
  await expect(doExame).toBeHidden();
  await expect(cabecalho(page)).toHaveText('Março de 2027');
});

test('data ou hora pela metade avisa e não salva', async ({ page }) => {
  await abrir(page, '/agenda', []);
  const enviados: unknown[] = [];
  await page.route(/\/v1\/agenda\/compromissos$/, (r) => {
    enviados.push(r.request().postDataJSON());
    return r.fulfill({ status: 201, json: meu('Exame falso', '2026-12-15') });
  });
  await page.getByRole('button', { name: 'Marcar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  const marcar = dialogo.getByRole('button', { name: 'Marcar' });
  const sair = () => dialogo.getByLabel('Local').focus();
  await dialogo.getByLabel('O que é').fill('Exame falso');

  const hora = dialogo.getByLabel('Hora', { exact: true });
  const avisoDaHora = dialogo.getByText('Complete a hora ou apague');
  await hora.focus();
  await page.keyboard.press('1');
  await sair();
  await expect(avisoDaHora).toBeVisible();
  await expect(marcar).toBeDisabled();
  await hora.fill('14:30');
  await expect(avisoDaHora).toHaveCount(0);
  await expect(marcar).toBeEnabled();

  await hora.focus();
  await page.keyboard.press('Backspace');
  await sair();
  await expect(avisoDaHora).toBeVisible();
  await expect(marcar).toBeDisabled();
  await hora.focus();
  for (let parte = 0; parte < 3; parte++) {
    await page.keyboard.press('Backspace');
    await page.keyboard.press('ArrowRight');
  }
  await expect(avisoDaHora).toHaveCount(0);
  await expect(marcar).toBeEnabled();

  const data = dialogo.getByLabel('Data');
  await data.focus();
  await page.keyboard.press('Backspace');
  await sair();
  await expect(dialogo.getByText('Complete a data')).toBeVisible();
  await expect(marcar).toBeDisabled();
  await data.fill('2026-12-15');
  await expect(marcar).toBeEnabled();

  await escolherRepeticao(page, 'Toda semana');
  await dialogo.getByLabel('Até (opcional)').focus();
  await page.keyboard.press('1');
  await sair();
  await expect(dialogo.getByText('Complete a data ou apague')).toBeVisible();
  await expect(marcar).toBeDisabled();
  await escolherRepeticao(page, 'Todo mês');
  await expect(marcar).toBeDisabled();
  await escolherRepeticao(page, 'Não repete');
  await expect(marcar).toBeEnabled();

  await dialogo.getByLabel('Vários dias (férias, viagem...)').check();
  await dialogo.getByLabel('Último dia').focus();
  await page.keyboard.press('1');
  await sair();
  await expect(dialogo.getByText('Complete a data')).toBeVisible();
  await expect(marcar).toBeDisabled();
  await dialogo.getByLabel('Vários dias (férias, viagem...)').uncheck();
  await expect(marcar).toBeEnabled();

  expect(enviados).toEqual([]);
  await marcar.click();
  await expect(dialogo).toBeHidden();
  expect(enviados).toEqual([
    expect.objectContaining({ data: '2026-12-15', hora: null, dataFim: null, repetirAte: null }),
  ]);
});

test('a legenda esconde e mostra cada tipo nas três visões e fica no endereço', async ({ page }) => {
  await abrir(page, '/agenda?visao=programacao', [
    meu('Reunião falsa', '2026-12-11'),
    conta('Luz falsa', HOJE),
    conta('Água falsa', '2026-12-15'),
  ]);
  const botaoConta = tipos(page).getByRole('button', { name: 'Conta' });
  await expect(botaoConta).toHaveAttribute('aria-pressed', 'true');
  await botaoConta.click();
  await expect(botaoConta).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/visao=programacao&ocultar=CONTA$/);
  await expect(programacao(page).getByText('Luz falsa')).toHaveCount(0);
  await expect(programacao(page).getByText('Reunião falsa')).toBeVisible();
  await expect(page.getByText('2 itens ocultos pelo filtro')).toBeVisible();
  await expect(page.getByText('Nada marcado hoje.')).toHaveCount(0);
  await expect(page.getByText('Nada à mostra hoje: há itens ocultos pelo filtro.')).toBeVisible();
  await page.screenshot({ path: `e2e/.saida/agenda-filtro-${test.info().project.name}.png` });

  await page.reload();
  await expect(botaoConta).toHaveAttribute('aria-pressed', 'false');
  await visao(page, 'Mês').click();
  await expect(page.getByRole('grid').getByRole('button', { name: 'Reunião falsa' })).toBeVisible();
  await expect(page.getByRole('grid').getByRole('button', { name: 'Luz falsa' })).toHaveCount(0);
  await expect(botaoConta).toHaveAttribute('aria-pressed', 'false');

  await visao(page, 'Semana').click();
  const semana = page.getByRole('region', { name: 'Semana' });
  await expect(semana.getByRole('button', { name: 'Reunião falsa' })).toBeVisible();
  await expect(semana.getByRole('button', { name: 'Luz falsa' })).toHaveCount(0);
  await tipos(page).getByRole('button', { name: 'Compromisso' }).click();
  await expect(semana.getByRole('button', { name: 'Reunião falsa' })).toHaveCount(0);
  await expect(page.getByText('2 itens ocultos pelo filtro')).toBeVisible();

  await page.getByRole('button', { name: 'Mostrar tudo' }).click();
  await expect(page).toHaveURL(/visao=semana$/);
  await expect(semana.getByRole('button', { name: 'Luz falsa' })).toBeVisible();
  await expect(semana.getByRole('button', { name: 'Reunião falsa' })).toBeVisible();
});

test('filtro com tipo desconhecido no endereço é ignorado, e o tipo oculto continua na legenda', async ({ page }) => {
  await abrir(page, '/agenda?visao=programacao&ocultar=NADA,VACINA', [meu('Reunião falsa', '2026-12-11')]);
  await expect(programacao(page).getByText('Reunião falsa')).toBeVisible();
  await expect(tipos(page).getByRole('button')).toHaveText(['Compromisso', 'Vacina']);
  await expect(page.getByText(/ocultos? pelo filtro/)).toHaveCount(0);
  await expect(page.getByText('Nada marcado hoje.')).toBeVisible();
});

test('se a releitura falha, os itens certos continuam na tela junto do erro', async ({ page }) => {
  await abrir(page, '/agenda?visao=programacao', [meu('Reunião falsa', '2026-12-11')]);
  await expect(programacao(page).getByText('Reunião falsa')).toBeVisible();
  await page.route(ITENS, (r) => r.fulfill({ status: 500, json: {} }));
  await sairEVoltar(page, 5);
  await expect(page.getByText('Não foi possível carregar a agenda.')).toBeVisible();
  await expect(programacao(page).getByText('Reunião falsa')).toBeVisible();
});

test('"Feito" que não salvou volta a ficar em aberto mesmo se a releitura também falha', async ({ page }) => {
  await abrir(page, '/agenda?visao=programacao', [meu('Dentista falso', '2026-12-03')]);
  await page.route(/\/compromissos\/.*\/concluido$/, (r) => r.fulfill({ status: 500, json: {} }));
  await paraTras(page)
    .getByRole('button', { name: /Dentista falso/ })
    .click();
  await page.route(ITENS, (r) => r.fulfill({ status: 500, json: {} }));
  const feito = page.getByRole('dialog', { name: 'Dentista falso' }).getByLabel('Feito');
  await feito.click();
  await expect(page.getByText('Não foi possível marcar o compromisso.')).toBeVisible();
  await expect(page.getByText('Não foi possível carregar a agenda.')).toBeVisible();
  await expect(feito).not.toBeChecked();
  await page.getByRole('dialog', { name: 'Dentista falso' }).getByRole('button', { name: 'Fechar' }).click();
  await expect(paraTras(page).getByRole('button', { name: /Dentista falso/ })).toBeVisible();
});

const sino = (page: Page) => page.getByRole('button', { name: /^Alertas/ });

async function conferirNoSino(page: Page, texto: RegExp, vezes: number) {
  await sino(page).click();
  const alertas = page.getByRole('dialog', { name: 'Alertas' });
  await expect(alertas).toBeVisible();
  await expect(alertas.getByRole('button', { name: texto })).toHaveCount(vezes);
  await page.keyboard.press('Escape');
  await expect(alertas).toBeHidden();
}

const SEM_MARCAR = /1 compromisso passou sem marcar como feito/;

async function excluirOQueFicouParaTras(page: Page) {
  let itens = [meu('Dentista falso', '2026-12-03')];
  await page.route(ITENS, (r) => r.fulfill({ json: itens }));
  await page.route(/\/v1\/agenda\/compromissos\/id-/, (r) => {
    itens = [];
    return r.fulfill({ status: 204 });
  });
  await entrarNoDia(page);
  await page.goto('/agenda?visao=programacao');
  await conferirNoSino(page, SEM_MARCAR, 1);
  await paraTras(page)
    .getByRole('button', { name: /Dentista falso/ })
    .click();
  await page.getByRole('button', { name: 'Excluir Dentista falso' }).click();
  await expect(paraTras(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toBeVisible();
}

test('excluir o que ficou para trás tira o aviso do sino quando o "Desfazer" fecha', async ({ page }) => {
  await excluirOQueFicouParaTras(page);
  await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toHaveCount(0);
  await conferirNoSino(page, SEM_MARCAR, 0);
});

test('excluir e sair da tela antes de o "Desfazer" fechar também atualiza o sino', async ({ page }) => {
  await excluirOQueFicouParaTras(page);
  await page.getByRole('link', { name: 'Início', exact: true }).first().click();
  await expect(page).not.toHaveURL(/agenda/);
  await conferirNoSino(page, SEM_MARCAR, 0);
});

test('remarcar o que ficou para trás e marcar um novo para hoje atualizam o sino', async ({ page }) => {
  const itens = [meu('Dentista falso', '2026-12-03')];
  await page.route(ITENS, (r) => r.fulfill({ json: itens }));
  await page.route(/\/v1\/agenda\/compromissos/, (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: itens[0] });
    const dados = r.request().postDataJSON() as { titulo: string; data: string };
    const salvo = meu(dados.titulo, dados.data);
    if (r.request().method() === 'PUT') itens[0] = salvo;
    else itens.push(salvo);
    return r.fulfill({ json: salvo });
  });
  await entrarNoDia(page);
  await page.goto('/agenda?visao=programacao');
  await conferirNoSino(page, SEM_MARCAR, 1);

  await paraTras(page)
    .getByRole('button', { name: /Dentista falso/ })
    .click();
  await page.getByRole('button', { name: 'Editar Dentista falso' }).click();
  const edicao = page.getByRole('dialog', { name: 'Editar compromisso' });
  await edicao.getByLabel('Data').fill('2027-01-20');
  await edicao.getByRole('button', { name: 'Salvar' }).click();
  await expect(edicao).toBeHidden();
  await conferirNoSino(page, SEM_MARCAR, 0);

  await page.getByRole('button', { name: 'Hoje', exact: true }).click();
  await conferirNoSino(page, /Hoje: Reunião falsa/, 0);
  await page.getByRole('button', { name: 'Marcar' }).click();
  const novo = page.getByRole('dialog', { name: 'Marcar compromisso' });
  await novo.getByLabel('O que é').fill('Reunião falsa');
  await expect(novo.getByLabel('Data')).toHaveValue(HOJE);
  await novo.getByRole('button', { name: 'Marcar' }).click();
  await expect(novo).toBeHidden();
  await conferirNoSino(page, /Hoje: Reunião falsa/, 1);
});

test('esconder compromisso esconde também o que ficou para trás, e "Mostrar tudo" traz de volta', async ({ page }) => {
  await abrir(page, '/agenda?visao=programacao', [meu('Dentista falso', '2026-12-03'), conta('Luz falsa', HOJE)]);
  await expect(paraTras(page)).toBeVisible();
  await tipos(page).getByRole('button', { name: 'Compromisso' }).click();
  await expect(paraTras(page)).toHaveCount(0);
  await expect(page.getByText('1 item oculto pelo filtro')).toBeVisible();
  await expect(programacao(page).getByText('Luz falsa')).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar tudo' }).click();
  await expect(paraTras(page).getByRole('button', { name: /Dentista falso/ })).toBeVisible();
});
