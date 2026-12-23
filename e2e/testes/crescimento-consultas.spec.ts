import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import {
  criarCrianca,
  haMeses,
  marcarConsulta,
  registrarNoDiario,
  type ConsultaDeTeste,
  type CriancaDeTeste,
} from './criancasDeTeste';

let crianca: CriancaDeTeste;

test.beforeEach(async ({ page }) => {
  await entrar(page);
  crianca = await criarCrianca(page, haMeses(8));
});

test.afterEach(async () => {
  await crianca.excluir();
});

const HOJE = daquiA(0);
const JA_PASSOU = haMeses(1, 5);

function daquiA(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const abrirConsultas = (page: Page) => page.goto(`/crescimento?c=${crianca.id}&aba=consultas`);
const marcadas = (page: Page) => page.getByRole('region', { name: 'Consultas marcadas' });
const levar = (page: Page) => page.getByRole('region', { name: 'Levar à consulta' });

async function consultaQueJaPassou(page: Page): Promise<ConsultaDeTeste> {
  const marcada = await marcarConsulta(page, crianca.id, HOJE, '09:00', 'UBS Teste');
  await page.route(`**/criancas/${crianca.id}/consultas`, async (rota) => {
    if (rota.request().method() !== 'GET') return rota.continue();
    const resposta = await rota.fetch();
    const abertas = (await resposta.json()) as ConsultaDeTeste[];
    await rota.fulfill({
      response: resposta,
      json: abertas.map((c) => (c.id === marcada.id && c.data === HOJE ? { ...c, data: JA_PASSOU, dias: -30 } : c)),
    });
  });
  return marcada;
}

const perguntaDaPassada = (page: Page) =>
  page.getByRole('region', { name: `A consulta de ${diaMes(JA_PASSOU)} aconteceu?` });

test('marca com hora, aparece no Vem aí, remarca e desmarca', async ({ page }) => {
  await abrirConsultas(page);
  await expect(marcadas(page).getByText(/^Nenhuma consulta marcada/)).toBeVisible();

  await page.getByRole('button', { name: 'Marcar consulta' }).click();
  const marcar = page.getByRole('dialog', { name: 'Marcar consulta' });
  await expect(marcar.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await marcar.getByLabel('Data').fill(daquiA(-1));
  await expect(marcar.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await marcar.getByLabel('Data').fill(daquiA(5));
  await marcar.getByLabel(/^Hora/).fill('14:30');
  await marcar.getByLabel(/^Profissional/).fill('UBS Teste');
  await marcar.getByRole('button', { name: 'Salvar' }).click();
  await expect(marcar).toBeHidden();
  await expect(marcadas(page).getByText(/ às 14:30 · UBS Teste$/)).toBeVisible();
  await expect(marcadas(page).getByText('em 5 dias')).toBeVisible();

  await page.getByRole('tab', { name: 'Início' }).click();
  await page
    .getByRole('region', { name: 'Vem aí' })
    .getByRole('button', { name: /Consulta em 5 dias às 14:30 · UBS Teste/ })
    .click();
  await expect(page).toHaveURL(/aba=consultas/);

  await marcadas(page)
    .getByRole('button', { name: /^Remarcar/ })
    .click();
  const remarcar = page.getByRole('dialog', { name: 'Remarcar consulta' });
  await expect(remarcar.getByLabel('Data')).toHaveValue(daquiA(5));
  await expect(remarcar.getByLabel(/^Hora/)).toHaveValue('14:30');
  await remarcar.getByLabel('Data').fill(daquiA(9));
  await remarcar.getByRole('button', { name: 'Salvar' }).click();
  await expect(marcadas(page).getByText('em 9 dias')).toBeVisible();

  await marcadas(page)
    .getByRole('button', { name: /^Desmarcar/ })
    .click();
  const desmarcar = page.getByRole('dialog', { name: 'Desmarcar consulta?' });
  await desmarcar.getByRole('button', { name: 'Desmarcar' }).click();
  await expect(marcadas(page).getByText(/^Nenhuma consulta marcada/)).toBeVisible();
});

test('mesmo dia e hora é recusado com o motivo e o que foi digitado fica', async ({ page }) => {
  await marcarConsulta(page, crianca.id, daquiA(5), '14:30');
  await abrirConsultas(page);
  await page.getByRole('button', { name: 'Marcar consulta' }).click();
  const marcar = page.getByRole('dialog', { name: 'Marcar consulta' });
  await marcar.getByLabel('Data').fill(daquiA(5));
  await marcar.getByLabel(/^Hora/).fill('14:30');
  await marcar.getByRole('button', { name: 'Salvar' }).click();

  await expect(marcar.getByText('Já existe uma consulta marcada para esse dia e horário')).toBeVisible();
  await expect(marcar.getByLabel('Data')).toHaveValue(daquiA(5));
  await marcar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(marcar).toBeHidden();
});

test('se desmarcar falha, a janela diz e a consulta continua', async ({ page }) => {
  const marcada = await marcarConsulta(page, crianca.id, daquiA(5));
  await page.route(`**/consultas/${marcada.id}`, (rota) => rota.fulfill({ status: 500, json: {} }));
  await abrirConsultas(page);
  await marcadas(page)
    .getByRole('button', { name: /^Desmarcar/ })
    .click();
  const desmarcar = page.getByRole('dialog', { name: 'Desmarcar consulta?' });
  await desmarcar.getByRole('button', { name: 'Desmarcar' }).click();

  await expect(desmarcar.getByRole('alert')).toBeVisible();
  await desmarcar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(marcadas(page).getByText('em 5 dias')).toBeVisible();
});

test('consulta nova no diário pergunta se é a marcada, e o Sim a fecha', async ({ page }) => {
  await marcarConsulta(page, crianca.id, daquiA(5));
  await page.goto(`/crescimento?c=${crianca.id}&aba=diario`);
  await page.getByRole('button', { name: 'Registrar' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  const pergunta = registro.getByRole('group', { name: `É a consulta marcada para ${diaMes(daquiA(5))}?` });
  await expect(pergunta).toHaveCount(0);

  await registro.getByRole('button', { name: 'Consulta', exact: true }).click();
  await expect(pergunta).toBeVisible();
  await expect(registro.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await page.screenshot({ path: `e2e/.saida/consulta-pergunta-${test.info().project.name}.png` });

  await pergunta.getByRole('button', { name: 'Sim' }).click();
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();
  await page.getByRole('tab', { name: 'Consultas' }).click();
  await expect(marcadas(page).getByText(/^Nenhuma consulta marcada/)).toBeVisible();
});

test('com Não a marcada continua, e excluir o registro avisa que o retorno sai junto', async ({ page }) => {
  await marcarConsulta(page, crianca.id, daquiA(5));
  await page.goto(`/crescimento?c=${crianca.id}&aba=diario`);
  await page.getByRole('button', { name: 'Registrar' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  await registro.getByRole('button', { name: 'Consulta', exact: true }).click();
  await registro.getByRole('button', { name: 'Não', exact: true }).click();
  await registro.getByLabel('Retorno').fill(daquiA(30));
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();

  await page.getByRole('tab', { name: 'Consultas' }).click();
  await expect(marcadas(page).getByText('em 5 dias')).toBeVisible();
  await expect(marcadas(page).getByText('em 30 dias · retorno')).toBeVisible();

  await page.getByRole('tab', { name: 'Diário' }).click();
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  const edicao = page.getByRole('dialog', { name: 'Editar registro' });
  await expect(edicao.getByText(/^É a consulta marcada/)).toHaveCount(0);
  await edicao.getByRole('button', { name: 'Excluir' }).click();
  const excluir = page.getByRole('dialog', { name: 'Excluir registro?' });
  await expect(excluir.getByText(/Se o retorno dele ainda estiver marcado, ele também sai/)).toBeVisible();
  await excluir.getByRole('button', { name: 'Excluir' }).click();
  await expect(edicao).toBeHidden();

  await page.getByRole('tab', { name: 'Consultas' }).click();
  await expect(marcadas(page).getByText('em 5 dias')).toBeVisible();
  await expect(marcadas(page).getByText('em 30 dias · retorno')).toHaveCount(0);
});

test('sem conseguir conferir as marcadas, avisa e deixa salvar', async ({ page }) => {
  await page.route(`**/criancas/${crianca.id}/consultas`, (rota) => rota.fulfill({ status: 500, json: {} }));
  await page.goto(`/crescimento?c=${crianca.id}&aba=diario`);
  await page.getByRole('button', { name: 'Registrar' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  await registro.getByRole('button', { name: 'Consulta', exact: true }).click();

  await expect(registro.getByText(/^Não deu para conferir as consultas marcadas/)).toBeVisible();
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();
});

test('a que passou é registrada pelo Início, já com a data e o local dela', async ({ page }) => {
  await consultaQueJaPassou(page);
  await page.goto(`/crescimento?c=${crianca.id}`);
  await expect(perguntaDaPassada(page).getByRole('button', { name: 'Não aconteceu' })).toBeInViewport();
  await page.screenshot({ path: `e2e/.saida/consulta-passou-inicio-${test.info().project.name}.png` });

  await perguntaDaPassada(page).getByRole('button', { name: 'Registrar' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  await expect(registro.getByLabel('Data')).toHaveValue(JA_PASSOU);
  await expect(registro.getByLabel('Profissional ou local')).toHaveValue('UBS Teste');
  await expect(registro.getByRole('button', { name: 'Sim' })).toHaveAttribute('aria-pressed', 'true');
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();
  await expect(perguntaDaPassada(page)).toHaveCount(0);
});

test('a que passou é remarcada para uma data nova', async ({ page }) => {
  await consultaQueJaPassou(page);
  await abrirConsultas(page);
  await perguntaDaPassada(page).getByRole('button', { name: 'Remarcar' }).click();
  const remarcar = page.getByRole('dialog', { name: 'Remarcar consulta' });
  await expect(remarcar.getByLabel('Data')).toHaveValue('');
  await remarcar.getByLabel('Data').fill(daquiA(3));
  await remarcar.getByRole('button', { name: 'Salvar' }).click();

  await expect(marcadas(page).getByText('em 3 dias')).toBeVisible();
  await expect(perguntaDaPassada(page)).toHaveCount(0);
});

test('a que não aconteceu sai da lista', async ({ page }) => {
  await consultaQueJaPassou(page);
  await abrirConsultas(page);
  await perguntaDaPassada(page).getByRole('button', { name: 'Não aconteceu' }).click();
  await page
    .getByRole('dialog', { name: 'A consulta não aconteceu?' })
    .getByRole('button', { name: 'Não aconteceu' })
    .click();
  await expect(perguntaDaPassada(page)).toHaveCount(0);
  await expect(marcadas(page).getByText(/^Nenhuma consulta marcada/)).toBeVisible();
});

test('o sino diz a hora da próxima e pergunta pela que passou', async ({ page }) => {
  await marcarConsulta(page, crianca.id, daquiA(3), '14:30');
  await page.route(`**/criancas/${crianca.id}/resumo`, async (rota) => {
    const resposta = await rota.fetch();
    await rota.fulfill({ response: resposta, json: { ...(await resposta.json()), consultaSemRegistro: JA_PASSOU } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /^Alertas: / }).click();
  const avisos = page.getByRole('dialog', { name: 'Alertas' }).getByRole('list', { name: 'Outros avisos' });
  await expect(
    avisos.getByRole('button', { name: new RegExp(`Consulta de ${crianca.nome} em 3 dias às 14:30`) }),
  ).toBeVisible();
  await avisos
    .getByRole('button', {
      name: new RegExp(`A consulta de ${crianca.nome} de ${diaMes(JA_PASSOU)} aconteceu`),
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`c=${crianca.id}&aba=consultas`));
});

test('Levar à consulta junta medidas, vacinas, marcos e perguntas', async ({ page }) => {
  await registrarNoDiario(page, crianca.id, { data: haMeses(3), tipo: 'CONSULTA', texto: 'Tudo bem', pesoKg: 6.4 });
  await registrarNoDiario(page, crianca.id, { data: haMeses(1), tipo: 'PESAGEM', pesoKg: 7.1 });
  await marcarConsulta(page, crianca.id, daquiA(5), '14:30', 'UBS Teste');
  await abrirConsultas(page);

  const parte = (nome: string) => levar(page).getByRole('region', { name: nome });
  await expect(parte('Medidas').getByText(/^Mudou desde a consulta de /)).toBeVisible();
  await expect(parte('Medidas').getByText(/^Peso: 6,400 kg → 7,100 kg \(P\d+\) em /)).toBeVisible();
  await expect(parte('Alertas')).toBeVisible();
  await expect(parte('Vacinas pendentes').getByText(/^BCG, dose única \(atrasada\)$/)).toBeVisible();
  await expect(parte('Vacinas pendentes').getByRole('listitem')).toHaveCount(5);
  await expect(parte('Marcos sem registro').getByRole('listitem').first()).toBeVisible();

  const perguntas = parte('Perguntas da família');
  await expect(perguntas.getByRole('button', { name: 'Adicionar' })).toBeDisabled();
  await perguntas.getByLabel('Nova pergunta').fill('Pode viajar de avião?');
  await perguntas.getByLabel('Nova pergunta').press('Enter');
  const pergunta = perguntas.getByRole('checkbox', { name: 'Pode viajar de avião?' });
  await expect(pergunta).not.toBeChecked();
  await expect(perguntas.getByLabel('Nova pergunta')).toHaveValue('');
  await page.screenshot({ path: `e2e/.saida/consultas-${test.info().project.name}.png`, fullPage: true });

  await pergunta.click();
  await expect(pergunta).toBeChecked();
  await page.reload();
  await expect(pergunta).toBeChecked();
  await perguntas.getByRole('button', { name: 'Apagar pergunta: Pode viajar de avião?' }).click();
  await expect(perguntas.getByText('Anote aqui o que não quer esquecer de perguntar.')).toBeVisible();

  await parte('Vacinas pendentes')
    .getByRole('button', { name: /Ver vacinas$/ })
    .click();
  await expect(page).toHaveURL(/aba=vacinas/);
  await page.goBack();
  await parte('Marcos sem registro')
    .getByRole('button', { name: /Ver marcos$/ })
    .click();
  await expect(page).toHaveURL(/aba=marcos/);
});

test('recém-nascido não tem nada pendente para levar', async ({ page }) => {
  await crianca.excluir();
  crianca = await criarCrianca(page, daquiA(0));
  await abrirConsultas(page);
  await expect(levar(page).getByText('Nenhuma medida ainda.')).toBeVisible();
  await expect(levar(page).getByText('Nenhum marco de fases anteriores sem registro.')).toBeVisible();
});

test('uma parte que falha não esconde as outras e tenta de novo sozinha', async ({ page }) => {
  let falhar = true;
  await page.route(`**/criancas/${crianca.id}/{medicoes,perguntas}`, (rota) =>
    falhar ? rota.fulfill({ status: 500, json: {} }) : rota.continue(),
  );
  await abrirConsultas(page);
  const parte = (nome: string) => levar(page).getByRole('region', { name: nome });

  await expect(parte('Vacinas pendentes').getByText(/BCG/)).toBeVisible();
  const deNovo = (nome: string) => parte(nome).getByRole('button', { name: 'Tentar de novo' });
  await expect(deNovo('Medidas')).toBeVisible();
  await expect(deNovo('Perguntas da família')).toBeVisible();
  falhar = false;
  await deNovo('Medidas').click();
  await expect(parte('Medidas').getByText('Nenhuma medida ainda.')).toBeVisible();
  await deNovo('Perguntas da família').click();
  await expect(parte('Perguntas da família').getByLabel('Nova pergunta')).toBeVisible();
});

test('pergunta que não foi guardada continua no campo', async ({ page }) => {
  await page.route(`**/criancas/${crianca.id}/perguntas`, (rota) =>
    rota.request().method() === 'POST' ? rota.fulfill({ status: 500, json: {} }) : rota.continue(),
  );
  await abrirConsultas(page);
  await levar(page).getByLabel('Nova pergunta').fill('Pode ir à praia?');
  await levar(page).getByRole('button', { name: 'Adicionar' }).click();
  await expect(page.getByText('Não foi possível guardar a pergunta.')).toBeVisible();
  await expect(levar(page).getByLabel('Nova pergunta')).toHaveValue('Pode ir à praia?');
});

test('se as consultas não carregam, avisa, tenta de novo e o resto da tela funciona', async ({ page }) => {
  let falhar = true;
  await page.route(`**/criancas/${crianca.id}/consultas`, (rota) =>
    falhar ? rota.fulfill({ status: 500, json: {} }) : rota.continue(),
  );
  await abrirConsultas(page);
  await expect(levar(page).getByText(/BCG/)).toBeVisible();
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(marcadas(page)).toBeVisible();
});

test('se as consultas não carregam, o Início abre sem a pergunta e sem erro', async ({ page }) => {
  await registrarNoDiario(page, crianca.id, { data: haMeses(1), tipo: 'PESAGEM', pesoKg: 7.1 });
  await page.route(`**/criancas/${crianca.id}/consultas`, (rota) => rota.fulfill({ status: 500, json: {} }));
  await page.goto(`/crescimento?c=${crianca.id}`);

  await expect(page.getByRole('region', { name: 'Vem aí' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Como estou crescendo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0);
  await expect(page.getByText(/aconteceu\?$/)).toHaveCount(0);
});

test('quem só pode ver enxerga tudo e não altera nada', async ({ page }) => {
  await consultaQueJaPassou(page);
  await marcarConsulta(page, crianca.id, daquiA(5));
  await page.route('**/familias/*/criancas', async (rota) => {
    const resposta = await rota.fetch();
    const criancas = (await resposta.json()) as object[];
    await rota.fulfill({ response: resposta, json: criancas.map((c) => ({ ...c, podeEditar: false })) });
  });
  await abrirConsultas(page);

  await expect(page.getByRole('region', { name: 'Consulta sem registro' })).toBeVisible();
  await expect(marcadas(page).getByText('em 5 dias')).toBeVisible();
  await expect(levar(page).getByText('Anote aqui o que não quer esquecer de perguntar.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^(Marcar|Registrar|Remarcar|Desmarcar|Não aconteceu|Adicionar)/ }),
  ).toHaveCount(0);

  await page.getByRole('tab', { name: 'Início' }).click();
  await expect(page.getByRole('region', { name: 'Vem aí' })).toBeVisible();
  await expect(page.getByText(/aconteceu\?$/)).toHaveCount(0);
});
