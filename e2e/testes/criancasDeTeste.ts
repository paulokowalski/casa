import { expect, type Page } from '@playwright/test';
import { unico } from './apoio';
import { criar } from './contasDeTeste';

const BASE = '/v1/crescimento';

export interface CriancaDeTeste {
  id: string;
  nome: string;
  excluir: () => Promise<void>;
}

const paraISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function haMeses(meses: number, dias = 0): string {
  const hoje = new Date();
  return paraISO(new Date(hoje.getFullYear(), hoje.getMonth() - meses, Math.min(hoje.getDate(), 28) - dias));
}

async function cabecalho(page: Page): Promise<{ Authorization: string }> {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  return { Authorization: `Bearer ${sessao.token}` };
}

async function idDaFamilia(page: Page): Promise<string> {
  const resposta = await page.request.get(`/casa-api${BASE}/familias`, { headers: await cabecalho(page) });
  const [familia] = (await resposta.json()) as { id: string }[];
  return familia?.id ?? (await criar<{ id: string }>(page, `${BASE}/familias`, { nome: 'Família E2E' })).id;
}

export async function criarCrianca(page: Page, nascimento: string): Promise<CriancaDeTeste> {
  const nome = `Bebe${unico()}`;
  const { id } = await criar<{ id: string }>(page, `${BASE}/familias/${await idDaFamilia(page)}/criancas`, {
    nome: `${nome} Teste`,
    nascimento,
    sexo: 'F',
  });
  const excluir = async () => {
    const resposta = await page.request.delete(`/casa-api${BASE}/criancas/${id}`, { headers: await cabecalho(page) });
    expect(resposta.status()).toBeLessThan(300);
  };
  return { id, nome, excluir };
}

export async function aplicarVacina(page: Page, criancaId: string, vacinaId: string, aplicadaEm: string) {
  const resposta = await page.request.put(`/casa-api${BASE}/criancas/${criancaId}/vacinas/${vacinaId}`, {
    headers: await cabecalho(page),
    data: { aplicadaEm },
  });
  expect(resposta.status()).toBe(200);
}

export interface ConsultaDeTeste {
  id: string;
  data: string;
  hora: string | null;
  profissional: string | null;
  dias: number;
}

export const marcarConsulta = (page: Page, criancaId: string, data: string, hora?: string, profissional?: string) =>
  criar<ConsultaDeTeste>(page, `${BASE}/criancas/${criancaId}/consultas`, { data, hora, profissional });

export const registrarNoDiario = (page: Page, criancaId: string, registro: object) =>
  criar<{ id: string }>(page, `${BASE}/criancas/${criancaId}/registros`, registro);

export async function marcarMarco(page: Page, criancaId: string, marcoId: string, atingidoEm: string, nota?: string) {
  const resposta = await page.request.put(`/casa-api${BASE}/criancas/${criancaId}/marcos/${marcoId}`, {
    headers: await cabecalho(page),
    data: { atingidoEm, nota },
  });
  expect(resposta.status()).toBe(200);
}
