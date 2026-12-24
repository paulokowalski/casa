import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarNoInicio } from './apoio';

const SAUDE = /\/casa-api\/v1\/geracao-solar\/saude$/;

const saudeFalsa = (page: Page, corpo: object) => page.route(SAUDE, (rota) => rota.fulfill({ json: corpo }));

const situacao = (page: Page) => page.getByLabel('Situação do sistema solar');

function mesDeHoje() {
  const hoje = new Date();
  return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1, dia: hoje.getDate() };
}

function isoDoDia(diasAtras: number, hora: string) {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${hora}:00`;
}

test('com tudo certo a Energia Solar diz que está funcionando e a hora da última leitura', async ({ page }) => {
  await saudeFalsa(page, { situacao: 'OK', alertas: [], ultimaLeitura: isoDoDia(0, '00:05') });
  await entrar(page);
  await page.goto('/energia');

  await expect(situacao(page)).toHaveText('Tudo funcionando · última leitura às 00h05');
});

test('leitura de ontem aparece como ontem e não como se fosse de hoje', async ({ page }) => {
  await saudeFalsa(page, { situacao: 'OK', alertas: [], ultimaLeitura: isoDoDia(1, '10:12') });
  await entrar(page);
  await page.goto('/energia');

  await expect(situacao(page)).toHaveText('Tudo funcionando · última leitura ontem às 10h12');
});

test('o inversor parado aparece no topo com o que fazer', async ({ page }) => {
  await saudeFalsa(page, {
    situacao: 'PROBLEMA',
    alertas: [
      { tipo: 'SEM_DADOS', titulo: 'O inversor parou de mandar dados', detalhe: 'Última leitura às 10h12.' },
      {
        tipo: 'RENDENDO_POUCO',
        titulo: 'Os painéis estão rendendo pouco',
        detalhe: 'Há 3 dias gerando menos de 40% do normal para a época (normal: 18,0 kWh por dia).',
      },
    ],
    ultimaLeitura: '2026-12-23T10:12:00',
  });
  await entrar(page);
  await page.goto('/energia');

  const alertas = situacao(page).getByRole('alert');
  await expect(alertas).toHaveCount(2);
  await expect(alertas.first()).toContainText('O inversor parou de mandar dados');
  await expect(alertas.first()).toContainText('Última leitura às 10h12.');
  await expect(alertas.last()).toContainText('Os painéis estão rendendo pouco');
  await page.screenshot({ path: `e2e/.saida/energia-saude-${test.info().project.name}.png` });
});

test('se a conferência falha, avisa e a geração continua aparecendo', async ({ page }) => {
  await page.route(SAUDE, (rota) => rota.fulfill({ status: 503, json: {} }));
  await entrar(page);
  await page.goto('/energia');

  await expect(situacao(page)).toHaveText('Não foi possível conferir o sistema.');
  await expect(page.getByText(/^Geração em /).first()).toBeVisible();
});

test('o mês de hoje diz até que dia vai, e o mês fechado não', async ({ page }) => {
  await saudeFalsa(page, { situacao: 'OK', alertas: [], ultimaLeitura: null });
  const { ano, mes, dia } = mesDeHoje();
  await entrar(page);
  await page.goto(`/energia?ano=${ano}&mes=${mes}`);

  await expect(page.getByText(new RegExp(`^até hoje, dia ${dia} · \\d+ dias? com geração$`))).toBeVisible();

  await page.getByRole('button', { name: 'Mês anterior' }).click();
  await expect(page.getByText(/^até hoje, dia/)).toHaveCount(0);
  await expect(page.getByText(/^\d+ dias? com geração$/)).toBeVisible();
});

test('o inversor parado entra no sino como urgente e leva para a Energia Solar', async ({ page }) => {
  await saudeFalsa(page, {
    situacao: 'PROBLEMA',
    alertas: [{ tipo: 'SEM_GERACAO', titulo: 'Ontem os painéis não geraram', detalhe: 'Foram 0,0 kWh.' }],
    ultimaLeitura: null,
  });
  await entrarNoInicio(page);

  await page.getByRole('button', { name: /^Alertas: \d+ novos?$/ }).click();
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await painel.getByRole('button', { name: /Ontem os painéis não geraram/ }).click();

  await expect(page).toHaveURL(/\/energia/);
});
