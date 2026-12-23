import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';
import { aplicarVacina, criarCrianca, haMeses, type CriancaDeTeste } from './criancasDeTeste';

let crianca: CriancaDeTeste | null = null;

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test.afterEach(async () => {
  await crianca?.excluir();
  crianca = null;
});

const abrirVacinas = (page: Page, id: string) => page.goto(`/crescimento?c=${id}&aba=vacinas`);

test('recém-nascido vê no topo a próxima vacina, e a dose futura não mostra prazo', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(0));
  await abrirVacinas(page, crianca.id);

  await expect(page.getByText(/^Próxima: 4 vacinas em \d{1,2} de [a-zç]+$/)).toBeVisible();
  await expect(page.getByText(/^dose única · até /).first()).toBeVisible();
  await expect(page.getByText('1ª dose', { exact: true }).first()).toBeVisible();
});

test('dose atrasada empurra a seguinte, e a que espera a anterior pode ser registrada @computador', async ({
  page,
}) => {
  crianca = await criarCrianca(page, haMeses(8));
  await aplicarVacina(page, crianca.id, 'penta1', haMeses(0, 20));
  await abrirVacinas(page, crianca.id);

  await expect(page.getByText(/^2ª dose · \d{1,2} [a-z]{3} \d{4}, 60 dias depois da dose anterior$/)).toHaveCount(1);
  await expect(page.getByText('3ª dose · 60 dias depois da dose anterior')).toHaveCount(1);
  await page.screenshot({ path: `e2e/.saida/vacinas-${test.info().project.name}.png`, fullPage: true });

  await page.getByRole('button', { name: 'Registrar VIP (poliomielite), 2ª dose' }).click();
  const registro = page.getByRole('dialog', { name: 'VIP (poliomielite) · 2ª dose' });
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();
  await expect(page.getByRole('button', { name: 'Editar VIP (poliomielite), 2ª dose' })).toBeVisible();
});

test('gripe registrada em Outras vacinas ocupa a dose do calendário e é editada por lá', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(8));
  await abrirVacinas(page, crianca.id);
  await expect(page.getByText('0 de 36 doses do calendário')).toBeVisible();
  await expect(page.getByText('Particulares ou de campanha (meningo B...).')).toBeVisible();

  await page.getByRole('button', { name: 'Adicionar' }).click();
  const registro = page.getByRole('dialog', { name: 'Outra vacina' });
  await registro.getByLabel('Vacina', { exact: true }).fill('Gripe da campanha');
  await registro.getByRole('button', { name: 'Salvar' }).click();
  await expect(registro).toBeHidden();

  await expect(page.getByText('1 de 36 doses do calendário')).toBeVisible();
  await expect(page.getByText(/^1ª dose \(anual\) · .* · registrada em Outras vacinas$/)).toBeVisible();
  await expect(page.getByRole('button', { name: /(Editar|Registrar) Influenza \(gripe\), 1ª dose/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Editar Gripe da campanha' })).toBeVisible();
});

test('na data, o Início e o sino dizem "tomar agora", sem chamar de atrasada', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(2, 5));
  for (const vacina of ['bcg', 'hepb']) await aplicarVacina(page, crianca.id, vacina, haMeses(2, 5));
  await page.goto(`/crescimento?c=${crianca.id}`);

  const vemAi = page.getByRole('region', { name: 'Vem aí' });
  await expect(vemAi.getByRole('button', { name: /4 vacinas.*tomar agora · Pentavalente/ })).toBeVisible();
  await expect(vemAi.getByText('atrasada')).toHaveCount(0);
  await page.screenshot({ path: `e2e/.saida/vem-ai-${test.info().project.name}.png`, fullPage: true });

  await page.getByRole('button', { name: /^Alertas: / }).click();
  await page
    .getByRole('dialog', { name: 'Alertas' })
    .getByRole('list', { name: 'Outros avisos' })
    .getByRole('button', { name: new RegExp(`${crianca.nome}: 4 vacinas para tomar agora`) })
    .click();
  await expect(page).toHaveURL(new RegExp(`c=${crianca.id}&aba=vacinas`));
});

test('depois de 30 dias a vacina fica atrasada no Início', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(4));
  await page.goto(`/crescimento?c=${crianca.id}`);

  const vemAi = page.getByRole('region', { name: 'Vem aí' });
  await expect(vemAi.getByRole('button', { name: /vacinas.*atrasada · BCG/ })).toBeVisible();
});

test('sem próxima data conhecida o topo não inventa uma', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(108));
  await abrirVacinas(page, crianca.id);

  await expect(page.getByText('0 de 36 doses do calendário')).toBeVisible();
  await expect(page.getByText(/^Próxima:/)).toHaveCount(0);
});

test('se as vacinas não carregam, a tela avisa e tenta de novo', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(0));
  let falhar = true;
  await page.route(`**/criancas/${crianca.id}/vacinas`, (rota) =>
    falhar ? rota.fulfill({ status: 500, json: {} }) : rota.continue(),
  );
  await abrirVacinas(page, crianca.id);

  const erro = page.getByRole('alert').filter({ has: page.getByRole('button', { name: 'Tentar de novo' }) });
  await expect(erro).toBeVisible();
  falhar = false;
  await erro.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('0 de 36 doses do calendário')).toBeVisible();
});

test('quem só pode ver não encontra botão de registrar, editar nem adicionar', async ({ page }) => {
  crianca = await criarCrianca(page, haMeses(8));
  await aplicarVacina(page, crianca.id, 'bcg', haMeses(8));
  await page.route('**/familias/*/criancas', async (rota) => {
    const resposta = await rota.fetch();
    const criancas = (await resposta.json()) as object[];
    await rota.fulfill({ response: resposta, json: criancas.map((c) => ({ ...c, podeEditar: false })) });
  });
  await abrirVacinas(page, crianca.id);

  await expect(page.getByText('1 de 36 doses do calendário')).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Registrar|Editar|Adicionar)/ })).toHaveCount(0);
});
