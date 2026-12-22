import { expect, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

const SENHA = 'senha-e2e-123';

export interface PessoaDeTeste {
  id: number;
  nome: string;
  email: string;
}

const dois = (n: number) => String(n).padStart(2, '0');

export function mesDistante(meses: number): { ano: number; mes: number } {
  const hoje = new Date();
  const alvo = new Date(hoje.getFullYear(), hoje.getMonth() + meses, 1);
  return { ano: alvo.getFullYear(), mes: alvo.getMonth() + 1 };
}

async function criar<T>(page: Page, caminho: string, dados: object): Promise<T> {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  const resposta = await page.request.post(`/casa-api${caminho}`, {
    headers: { Authorization: `Bearer ${sessao.token}` },
    data: dados,
  });
  expect(resposta.status()).toBe(201);
  return (await resposta.json()) as T;
}

export async function criarPessoa(page: Page): Promise<PessoaDeTeste> {
  const sufixo = unico();
  const pessoa = { nome: `E2E PESSOA ${sufixo}`.toUpperCase(), email: `pessoa-${sufixo}@e2e.local` };
  const { id } = await criar<{ id: number }>(page, '/v1/pessoas', { ...pessoa, senha: SENHA, papel: 'USUARIO' });
  return { id, ...pessoa };
}

export async function criarConta(
  page: Page,
  pessoaId: number,
  conta: { descricao: string; valor: number; meses: number; dia: number },
): Promise<void> {
  const { ano, mes } = mesDistante(conta.meses);
  await criar(page, '/v1/contas', {
    pessoaId,
    categoriaId: null,
    descricao: conta.descricao,
    tipo: 'UNICA',
    valor: conta.valor,
    diaVencimento: conta.dia,
    competenciaInicio: `${ano}-${dois(mes)}`,
    valorVariavel: false,
    debitoAutomatico: false,
  });
}

export async function criarFinanciamento(page: Page, pessoaId: number, descricao: string): Promise<void> {
  const { ano, mes } = mesDistante(-2);
  await criar(page, '/v1/contas', {
    pessoaId,
    categoriaId: null,
    descricao,
    tipo: 'PARCELADA',
    valor: 100,
    diaVencimento: 1,
    competenciaInicio: `${ano}-${dois(mes)}`,
    parcelaInicial: 1,
    totalParcelas: 12,
    valorVariavel: false,
    debitoAutomatico: false,
  });
}

export async function entrarComo(page: Page, pessoa: PessoaDeTeste): Promise<void> {
  await page.evaluate(() => window.localStorage.removeItem('casa.sessao'));
  await entrar(page, pessoa.email, SENHA);
}
