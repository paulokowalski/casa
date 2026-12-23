import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';

const FICHA_VAZIA = {
  placa: null,
  cor: null,
  motor: null,
  potenciaCv: null,
  cambio: null,
  consumoCidade: null,
  consumoEstrada: null,
  quilometragem: null,
  observacoes: null,
};

function mesesAtras(meses: number): string {
  const agora = new Date();
  const mes = new Date(agora.getFullYear(), agora.getMonth() - meses, 1);
  return `${String(mes.getMonth() + 1).padStart(2, '0')}/${mes.getFullYear()}`;
}

function carro(apelido: string, valores: [mesesAtras: number, valor: number][], campos: { ano?: number } = {}) {
  const historico = valores.map(([meses, valor]) => ({ mesReferencia: mesesAtras(meses), valor }));
  const ultimo = historico[historico.length - 1];
  return {
    id: apelido,
    apelido,
    codigoFipe: '990001-1',
    anoModelo: `${campos.ano ?? 2019}-1`,
    marca: 'MARCA FIPE E2E',
    modelo: `MODELO ${apelido}`,
    ano: 2019,
    combustivel: 'Gasolina',
    ficha: FICHA_VAZIA,
    valorAtual: ultimo.valor,
    mesReferencia: ultimo.mesReferencia,
    historico,
    atualizadoEm: '2026-12-01T10:00:00Z',
    ...campos,
  };
}

const responderCarros = (page: Page, carros: ReturnType<typeof carro>[]) =>
  page.route(/\/v1\/veiculos$/, (rota) => rota.fulfill({ json: carros }));

test('a variação diz o período real, a perda em reais e não repete os dados da FIPE', async ({ page }) => {
  await entrar(page);
  await responderCarros(page, [
    carro('Carro A', [
      [3, 50000],
      [0, 47000],
    ]),
  ]);
  await page.goto('/carros');

  await expect(page.getByRole('heading', { name: 'Variação em 3 meses' })).toBeVisible();
  await expect(page.getByText('-6,0%').first()).toBeVisible();
  await expect(page.getByText(/perdeu R\$\s3\.000 · R\$\s1\.000 por mês/)).toBeVisible();
  await expect(page.getByLabel('Ficha técnica')).toContainText('990001-1');
  await expect(page.getByLabel('Ficha técnica')).toContainText('Ficha técnica não preenchida.');
  await expect(page.getByLabel('Dados da tabela FIPE')).toHaveCount(0);
  await expect(page.getByText('a consulta à FIPE está atrasada')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Trocar ano-modelo' })).toHaveCount(0);
});

test('avisa quando a FIPE está atrasada', async ({ page }) => {
  await entrar(page);
  await responderCarros(page, [
    carro('Carro A', [
      [5, 50000],
      [2, 47000],
    ]),
  ]);
  await page.goto('/carros');

  await expect(page.getByText(`Valor de ${mesesAtras(2)}: a consulta à FIPE está atrasada.`)).toBeVisible();
});

test('zero km há um ano pede o ano-modelo e abre a edição do carro', async ({ page }) => {
  await entrar(page);
  await responderCarros(page, [
    carro(
      'Carro Novo',
      [
        [12, 90000],
        [0, 88000],
      ],
      { ano: 32000 },
    ),
  ]);
  await page.goto('/carros');

  await page.getByRole('button', { name: 'Trocar ano-modelo' }).click();
  const editar = page.getByRole('dialog', { name: 'Editar carro' });
  await expect(editar.getByLabel('Nome do carro')).toHaveValue('Carro Novo');
  await expect(editar.getByRole('button', { name: 'Pesquisar outro carro' })).toBeVisible();
});

test('o Início soma os carros e o gráfico deixa escolher qual ver', async ({ page, isMobile }) => {
  await responderCarros(page, [
    carro('Carro A', [
      [3, 50000],
      [0, 47000],
    ]),
    carro('Carro B', [
      [1, 30000],
      [0, 30300],
    ]),
  ]);
  await entrar(page);
  await page.goto('/');

  const indicadores = page.getByLabel('Indicadores');
  await expect(indicadores.getByRole('heading', { name: 'Carros · FIPE' })).toBeVisible();
  await expect(indicadores).toContainText(/R\$\s77\.300/);
  await expect(indicadores).toContainText('2 carros');
  if (isMobile) return;

  await expect(page.getByText('Carro A · MODELO Carro A')).toBeVisible();
  await expect(page.getByText('↓ 6% em 3 meses')).toBeVisible();
  await page.getByRole('combobox', { name: 'Carro', exact: true }).click();
  await page.getByRole('option', { name: 'Carro B' }).click();
  await expect(page.getByText('Carro B · MODELO Carro B')).toBeVisible();
  await expect(page.getByText('↑ 1% em 1 mês')).toBeVisible();
});

test('o gráfico do Início diz se o carro escolhido perdeu, ganhou, manteve ou tem pouco histórico', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'o gráfico do carro só aparece no computador');
  await responderCarros(page, [
    carro('Caiu', [
      [3, 50000],
      [0, 47000],
    ]),
    carro('Subiu', [
      [1, 30000],
      [0, 30300],
    ]),
    carro('Igual', [
      [1, 40000],
      [0, 40000],
    ]),
    carro('Recente', [[0, 20000]]),
  ]);
  await entrar(page);
  await page.goto('/');

  const escolha = page.getByRole('combobox', { name: 'Carro', exact: true });
  const escolher = async (nome: string) => {
    await escolha.click();
    await page.getByRole('option', { name: nome, exact: true }).click();
  };
  const perda = page.getByText(/Depreciação média de R\$\s1\.000\/mês · projeção em 12 meses: R\$\s35\.000/);
  await expect(perda).toBeVisible();

  await escolher('Subiu');
  await expect(page.getByText(/O valor se manteve ou subiu no período — média de \+R\$\s300\/mês/)).toBeVisible();
  await expect(perda).toHaveCount(0);

  await escolher('Igual');
  await expect(page.getByText(/O valor se manteve ou subiu no período — média de \+R\$\s0\/mês/)).toBeVisible();

  await escolher('Recente');
  await expect(page.getByText('Histórico FIPE insuficiente.')).toBeVisible();
  await expect(page.getByText('O valor se manteve ou subiu')).toHaveCount(0);

  await escolher('Caiu');
  await expect(perda).toBeVisible();
});

test('com a API dos carros fora o Início diz que não carregou, e não que falta histórico', async ({
  page,
  isMobile,
}) => {
  await page.route(/\/v1\/veiculos$/, (rota) => rota.fulfill({ status: 500, json: { mensagem: 'Falha de teste' } }));
  await entrar(page);
  await page.goto('/');

  const indicador = page.getByRole('heading', { name: 'Carro · FIPE' }).locator('xpath=ancestor::*[.//p][1]');
  await expect(indicador.getByText('—', { exact: true }).first()).toBeVisible();
  if (isMobile) return;

  await expect(page.getByText('Não foi possível carregar o histórico FIPE.')).toBeVisible();
  await expect(page.getByText('Histórico FIPE insuficiente.')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Carro', exact: true })).toHaveCount(0);
});

test('com um carro só o Início mostra o carro, sem escolha', async ({ page }) => {
  await responderCarros(page, [
    carro('Carro A', [
      [3, 50000],
      [0, 47000],
    ]),
  ]);
  await entrar(page);
  await page.goto('/');

  const indicadores = page.getByLabel('Indicadores');
  await expect(indicadores.getByRole('heading', { name: 'Carro · FIPE' })).toBeVisible();
  await expect(indicadores).toContainText('Carro A · MODELO Carro A');
  await expect(page.getByRole('combobox', { name: 'Carro', exact: true })).toHaveCount(0);
});
