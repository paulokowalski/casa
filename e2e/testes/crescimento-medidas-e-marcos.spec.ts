import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { criarCrianca, haMeses, marcarMarco, registrarNoDiario, type CriancaDeTeste } from './criancasDeTeste';

let crianca: CriancaDeTeste | null = null;

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test.afterEach(async () => {
  await crianca?.excluir();
  crianca = null;
});

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const dataCurta = (iso: string) =>
  `${Number(iso.slice(8, 10))} ${MESES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

function somarMeses(iso: string, meses: number): string {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 + meses, Number(iso.slice(8, 10)));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const medidas = (page: Page) => page.getByRole('region', { name: 'Como estou crescendo' });
const abrirMarcos = (page: Page, id: string) => page.goto(`/crescimento?c=${id}&aba=marcos`);
const marco = (page: Page, texto: string) => page.getByRole('checkbox', { name: texto });
const editarMarco = (page: Page, texto: string) => page.getByRole('button', { name: `Data e anotação de ${texto}` });
const falhar = (page: Page, caminho: string, metodo: string) =>
  page.route(caminho, (rota) =>
    rota.request().method() === metodo ? rota.fulfill({ status: 500, json: {} }) : rota.fallback(),
  );

async function somenteLeitura(page: Page) {
  await page.route('**/familias/*/criancas', async (rota) => {
    const resposta = await rota.fetch();
    const criancas = (await resposta.json()) as object[];
    await rota.fulfill({ response: resposta, json: criancas.map((c) => ({ ...c, podeEditar: false })) });
  });
}

test('cada medida do Início abre a própria curva, com o percentil explicado', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await registrarNoDiario(page, crianca.id, {
    data: haMeses(1),
    tipo: 'PESAGEM',
    pesoKg: 7.4,
    comprimentoCm: 66,
    perimetroCm: 42,
  });
  await page.goto(`/crescimento?c=${crianca.id}`);

  await medidas(page)
    .getByRole('button', { name: /Altura/ })
    .click();
  await expect(page).toHaveURL(/aba=curvas/);
  await expect(page).toHaveURL(/medida=COMPRIMENTO/);
  await expect(page.getByRole('button', { name: 'Altura', pressed: true })).toBeVisible();
  await expect(page.getByText(/^P\d+: de cada 100 meninas da mesma idade, \d+ são mais baixas\.$/)).toBeVisible();

  await page.getByRole('button', { name: 'Cabeça' }).click();
  await expect(page).toHaveURL(/medida=PERIMETRO/);
  await expect(page.getByText(/têm a cabeça menor\.$/)).toBeVisible();

  await page.getByRole('tab', { name: 'Início' }).click();
  await medidas(page).getByRole('button', { name: 'Ver curvas' }).click();
  await expect(page.getByRole('button', { name: 'Peso', pressed: true })).toBeVisible();
  await expect(page.getByText(/pesam menos\.$/)).toBeVisible();
});

test('peso que caiu diz quanto perdeu, sem "Ganhou" negativo', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await registrarNoDiario(page, crianca.id, { data: haMeses(2), tipo: 'PESAGEM', pesoKg: 7.5 });
  await registrarNoDiario(page, crianca.id, { data: haMeses(1), tipo: 'PESAGEM', pesoKg: 7.3 });
  await page.goto(`/crescimento?c=${crianca.id}`);

  await expect(medidas(page).getByText(/^Perdeu 200 g em \d+ dias \(−\d+ g\/dia/)).toBeVisible();
  await expect(medidas(page).getByText(/Ganhou/)).toHaveCount(0);
});

test('Registrar medida pelo Início avisa o número estranho e salva mesmo assim', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  const ultima = haMeses(1);
  await registrarNoDiario(page, crianca.id, { data: ultima, tipo: 'PESAGEM', pesoKg: 7.35 });
  await page.goto(`/crescimento?c=${crianca.id}`);

  await medidas(page).getByRole('button', { name: 'Registrar medida' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  await expect(registro.getByRole('button', { name: 'Pesagem', pressed: true })).toBeVisible();
  await registro.getByLabel('Peso (kg)').fill('73,5');
  await expect(registro.getByText(`73,50 kg está certo? A última foi 7,350 kg em ${dataCurta(ultima)}.`)).toBeVisible();
  await registro.getByLabel('Peso (kg)').fill('7,5');
  await expect(registro.getByText(/está certo\?/)).toHaveCount(0);
  await registro.getByLabel('Peso (kg)').fill('73,5');
  await registro.getByRole('button', { name: 'Salvar' }).click();

  await expect(registro).toBeHidden();
  await expect(medidas(page).getByText('73,50 kg')).toBeVisible();
});

test('o aviso de pesagem atrasada tem o botão Registrar', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await page.goto(`/crescimento?c=${crianca.id}`);

  const aviso = page.getByRole('alert').filter({ hasText: 'Nenhuma pesagem registrada' });
  await aviso.getByRole('button', { name: 'Registrar' }).click();

  await expect(page.getByRole('dialog', { name: 'Novo registro' }).getByLabel('Peso (kg)')).toBeFocused();
});

test('quem só pode ver não tem como registrar nem marcar a fase', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await somenteLeitura(page);
  await page.goto(`/crescimento?c=${crianca.id}`);

  await expect(medidas(page).getByRole('button', { name: 'Ver curvas' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Registrar/ })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Marcos' }).click();
  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await expect(marco(page, 'Localiza o som')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Já fazia tudo desta fase' })).toHaveCount(0);
});

test('desmarcar um marco com data pede confirmação, e cancelar mantém', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  const quando = haMeses(0, 5);
  await marcarMarco(page, crianca.id, 'm04a', quando);
  await abrirMarcos(page, crianca.id);

  await marco(page, 'Brinca de esconde-achou').click();
  const confirmar = page.getByRole('dialog', { name: 'Desmarcar este marco?' });
  await expect(confirmar.getByText(`Brinca de esconde-achou. A data (${dataCurta(quando)}) sai junto.`)).toBeVisible();
  await confirmar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirmar).toBeHidden();
  await expect(marco(page, 'Brinca de esconde-achou')).toBeChecked();

  await marco(page, 'Brinca de esconde-achou').click();
  await confirmar.getByRole('button', { name: 'Desmarcar' }).click();
  await expect(marco(page, 'Brinca de esconde-achou')).not.toBeChecked();
});

test('marcar um marco de fase que já passou pede a data, já com a aproximada', async ({ page }) => {
  const nascimento = haMeses(7);
  crianca = await criarCrianca(page, nascimento);
  await abrirMarcos(page, crianca.id);

  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await marco(page, 'Localiza o som').click();
  const detalhe = page.getByRole('dialog', { name: 'Localiza o som' });
  await expect(detalhe.getByText('Pode ser uma data aproximada.')).toBeVisible();
  await expect(detalhe.getByLabel('Quando aconteceu')).toHaveValue(somarMeses(nascimento, 6));
  await detalhe.getByRole('button', { name: 'Salvar' }).click();

  await expect(detalhe).toBeHidden();
  await expect(marco(page, 'Localiza o som')).toBeChecked();
  await expect(page.getByText(/· aos 6 meses/)).toBeVisible();
});

test('Já fazia tudo desta fase marca a fase inteira sem data', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await marcarMarco(page, crianca.id, 'm03d', haMeses(2));
  await abrirMarcos(page, crianca.id);

  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await page.getByRole('button', { name: 'Já fazia tudo desta fase' }).click();

  for (const texto of ['Busca objetos ativamente', 'Leva objetos à boca', 'Localiza o som'])
    await expect(marco(page, texto)).toBeChecked();
  await expect(page.getByText('· sem data', { exact: true })).toHaveCount(3);
  await expect(page.getByText(/· aos /)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Já fazia tudo desta fase' })).toHaveCount(0);
});

test('se marcar a fase falha, avisa e nada muda', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await page.route(`**/criancas/${crianca.id}/marcos/fases/*`, (rota) => rota.fulfill({ status: 500, json: {} }));
  await abrirMarcos(page, crianca.id);

  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await page.getByRole('button', { name: 'Já fazia tudo desta fase' }).click();

  await expect(page.getByText('Não foi possível marcar a fase.')).toBeVisible();
  await expect(marco(page, 'Localiza o som')).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Já fazia tudo desta fase' })).toBeEnabled();
});

test('depois dos 3 anos não há fase atual, e o Início continua abrindo', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(48));
  await abrirMarcos(page, crianca.id);

  await expect(page.getByText(/^Os marcos da caderneta vão até os 3 anos\./)).toBeVisible();
  await expect(page.getByText('fase atual', { exact: true })).toHaveCount(0);
  await expect(page.getByText('já passou', { exact: true })).toHaveCount(11);

  await page.getByRole('tab', { name: 'Início' }).click();
  await expect(page.getByRole('region', { name: 'Vem aí' })).toBeVisible();
});

test('marco da fase atual é marcado direto, sem abrir a janela', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await abrirMarcos(page, crianca.id);

  await marco(page, 'Senta sem apoio').click();

  await expect(marco(page, 'Senta sem apoio')).toBeChecked();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText(/· aos \d+ meses/)).toBeVisible();
});

test('marco sem data nem anotação é desmarcado direto, sem confirmação', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await abrirMarcos(page, crianca.id);
  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await page.getByRole('button', { name: 'Já fazia tudo desta fase' }).click();
  await expect(marco(page, 'Localiza o som')).toBeChecked();

  await marco(page, 'Localiza o som').click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(marco(page, 'Localiza o som')).not.toBeChecked();
});

test('se marcar ou desmarcar falha, avisa e o marco fica como estava', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await marcarMarco(page, crianca.id, 'm04a', haMeses(0, 5));
  await falhar(page, `**/criancas/${crianca.id}/marcos/*`, 'PUT');
  await falhar(page, `**/criancas/${crianca.id}/marcos/*`, 'DELETE');
  await abrirMarcos(page, crianca.id);

  await marco(page, 'Senta sem apoio').click();
  await expect(page.getByText('Não foi possível marcar.')).toBeVisible();
  await expect(marco(page, 'Senta sem apoio')).not.toBeChecked();

  await marco(page, 'Brinca de esconde-achou').click();
  await page.getByRole('dialog', { name: 'Desmarcar este marco?' }).getByRole('button', { name: 'Desmarcar' }).click();
  await expect(page.getByText('Não foi possível desmarcar.')).toBeVisible();
  await expect(marco(page, 'Brinca de esconde-achou')).toBeChecked();
});

test('se salvar a data falha, a janela continua aberta com o que foi digitado', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await falhar(page, `**/criancas/${crianca.id}/marcos/*`, 'PUT');
  await abrirMarcos(page, crianca.id);
  await page.getByRole('button', { name: /4 a 6 meses/ }).click();

  await marco(page, 'Localiza o som').click();
  const detalhe = page.getByRole('dialog', { name: 'Localiza o som' });
  await detalhe.getByLabel('Anotação').fill('virava para a porta');
  await detalhe.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByText('Não foi possível marcar.')).toBeVisible();
  await expect(detalhe).toBeVisible();
  await expect(detalhe.getByLabel('Anotação')).toHaveValue('virava para a porta');
  await detalhe.getByRole('button', { name: 'Cancelar' }).click();
  await expect(marco(page, 'Localiza o som')).not.toBeChecked();
});

test('sem data o marco não é salvo, e a janela pede uma aproximada', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await abrirMarcos(page, crianca.id);
  await page.getByRole('button', { name: /4 a 6 meses/ }).click();

  await marco(page, 'Localiza o som').click();
  const detalhe = page.getByRole('dialog', { name: 'Localiza o som' });
  await detalhe.getByLabel('Quando aconteceu').fill('');

  await expect(detalhe.getByText('Informe uma data aproximada.')).toBeVisible();
  await expect(detalhe.getByRole('button', { name: 'Salvar' })).toBeDisabled();
});

test('um marco sem data ganha data e anotação pela edição', async ({ page }) => {
  const nascimento = haMeses(7);
  crianca = await criarCrianca(page, nascimento);
  await abrirMarcos(page, crianca.id);
  await page.getByRole('button', { name: /4 a 6 meses/ }).click();
  await page.getByRole('button', { name: 'Já fazia tudo desta fase' }).click();
  await expect(page.getByText('· sem data', { exact: true })).toHaveCount(4);

  await editarMarco(page, 'Localiza o som').click();
  const detalhe = page.getByRole('dialog', { name: 'Localiza o som' });
  await detalhe.getByLabel('Quando aconteceu').fill(somarMeses(nascimento, 5));
  await detalhe.getByLabel('Anotação').fill('virava para a porta');
  await detalhe.getByRole('button', { name: 'Salvar' }).click();

  await expect(detalhe).toBeHidden();
  await expect(page.getByText('· sem data', { exact: true })).toHaveCount(3);
  await expect(page.getByText(/· aos 5 meses · virava para a porta/)).toBeVisible();
});

test('se as medidas anteriores não carregam, o registro avisa só pelos limites e salva', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await registrarNoDiario(page, crianca.id, { data: haMeses(1), tipo: 'PESAGEM', pesoKg: 7.35 });
  await page.goto(`/crescimento?c=${crianca.id}`);
  await falhar(page, `**/criancas/${crianca.id}/medicoes`, 'GET');

  await medidas(page).getByRole('button', { name: 'Registrar medida' }).click();
  const registro = page.getByRole('dialog', { name: 'Novo registro' });
  await registro.getByLabel('Peso (kg)').fill('73,5');
  await expect(registro.getByText('73,50 kg está certo? Confira a vírgula.')).toBeVisible();
  await registro.getByLabel('Peso (kg)').fill('9,9');
  await expect(registro.getByText(/está certo\?/)).toHaveCount(0);
  await registro.getByRole('button', { name: 'Salvar' }).click();

  await expect(registro).toBeHidden();
  await expect(medidas(page).getByText('9,90 kg')).toBeVisible();
});

test('editar a criança com a curva de Altura aberta mantém a Altura', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(7));
  await page.goto(`/crescimento?c=${crianca.id}&aba=curvas&medida=COMPRIMENTO`);
  await expect(page.getByRole('button', { name: 'Altura', pressed: true })).toBeVisible();

  await page.getByRole('button', { name: 'Mais opções' }).click();
  await page.getByRole('menuitem', { name: `Dados de ${crianca.nome}` }).click();
  await page
    .getByRole('dialog', { name: `Dados de ${crianca.nome} Teste` })
    .getByRole('button', { name: 'Salvar' })
    .click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/medida=COMPRIMENTO/);
  await expect(page.getByRole('button', { name: 'Altura', pressed: true })).toBeVisible();
});
