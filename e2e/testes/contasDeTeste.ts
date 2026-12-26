import { expect, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

export const SENHA = 'senha-e2e-123';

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

export async function criar<T>(page: Page, caminho: string, dados: object): Promise<T> {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  const resposta = await page.request.post(`/casa-api${caminho}`, {
    headers: { Authorization: `Bearer ${sessao.token}` },
    data: dados,
  });
  expect(resposta.status()).toBe(201);
  return (await resposta.json()) as T;
}

export async function criarPessoa(page: Page, extras: { renda?: number } = {}): Promise<PessoaDeTeste> {
  const sufixo = unico();
  const pessoa = { nome: `E2E PESSOA ${sufixo}`.toUpperCase(), email: `pessoa-${sufixo}@e2e.local` };
  const { id } = await criar<{ id: number }>(page, '/v1/pessoas', {
    ...pessoa,
    ...extras,
    senha: SENHA,
    papel: 'USUARIO',
  });
  return { id, ...pessoa };
}

export interface CartaoDeTeste {
  id: string;
  nome: string;
}

const CATEGORIA_E2E = '00000000-0000-0000-0000-0000000000a1';

export async function criarCartao(page: Page, diaVencimento: number | null = null): Promise<CartaoDeTeste> {
  const nome = `CARTAO ${unico()}`.toUpperCase();
  const { id } = await criar<{ id: string }>(page, '/v1/cartoes', { nome, diaFechamento: null, diaVencimento });
  return { id, nome };
}

export async function idDaCategoria(page: Page, nome: string): Promise<string> {
  const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
  const resposta = await page.request.get('/casa-api/v1/categorias', {
    headers: { Authorization: `Bearer ${sessao.token}` },
  });
  const categorias = (await resposta.json()) as { id: string; nome: string }[];
  const categoria = categorias.find((c) => c.nome === nome);
  if (!categoria) throw new Error(`A categoria ${nome} não existe no banco de teste.`);
  return categoria.id;
}

export async function criarCompra(
  page: Page,
  pessoa: PessoaDeTeste,
  cartao: CartaoDeTeste,
  compra: { produto: string; fatura: string; parcelas?: number; categoriaId?: string },
): Promise<void> {
  await criar(page, '/v1/compras', {
    nomeProduto: compra.produto,
    valorProduto: 300,
    dataCompra: `${compra.fatura}-01`,
    primeiraFatura: compra.fatura,
    numeroParcelas: compra.parcelas ?? 1,
    nomePessoaCompra: pessoa.nome,
    tipoLancamentoId: cartao.id,
    categoriaId: compra.categoriaId ?? CATEGORIA_E2E,
  });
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
  await entrar(page, pessoa.email, SENHA);
}

export async function criarCarro(page: Page, apelido: string): Promise<() => Promise<void>> {
  const codigoFipe = `${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}-1`;
  const { id } = await criar<{ id: string }>(page, '/v1/veiculos', {
    apelido,
    codigoFipe,
    anoModelo: '2020-1',
    ficha: {},
  });
  return async () => {
    const sessao = await page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? '{}'));
    const resposta = await page.request.delete(`/casa-api/v1/veiculos/${id}`, {
      headers: { Authorization: `Bearer ${sessao.token}` },
    });
    expect(resposta.status()).toBeLessThan(300);
  };
}

export async function segurar(page: Page, endereco: RegExp, qual: (pedido: URLSearchParams) => boolean = () => true) {
  let liberar = () => {};
  const liberado = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  await page.route(endereco, async (rota) => {
    if (qual(new URL(rota.request().url()).searchParams)) await liberado;
    await rota.fallback();
  });
  return () => liberar();
}
