import { comprasService, despesasService } from '../../services/financas';
import { contasService, faturaService, rendaService } from '../../services/contas';
import { juntarDados } from './dadosDaCasa';
import { idxParaRef, mesIdx } from './parcelas';
import type { Competencia, Conta, Fatura, Lancamento } from '../../types/contas';
import type { Parcela } from '../../types/financas';

export interface TotalDaPessoa {
  id: number;
  nome: string;
  renda: number | null;
  gastos: number;
  sobra: number | null;
}

export type Donos = ReadonlyMap<string, string[]>;

/** O que a visão mensal precisa de uma pessoa: contas, cartão e renda (com 12 meses para trás). */
export interface DadosDoMes {
  lancamentos: Lancamento[];
  contas: Conta[];
  parcelasCartao: Parcela[];
  cartaoPorMes: Map<number, number>;
  renda: number | null;
  rendaHerdada: boolean;
  rendaDoCadastro: boolean;
  rendaIndisponivel: boolean;
  faturas: Fatura[];
  donos: Donos;
  porPessoa: TotalDaPessoa[];
}

export const competenciaDe = (ano: number, mes: number): Competencia => `${ano}-${String(mes).padStart(2, '0')}`;

type PessoaDasFinancas = { id: number; nome: string };

export async function carregarDadosDaVisao(
  pessoas: PessoaDasFinancas[],
  ano: number,
  mes: number,
): Promise<DadosDoMes> {
  const [primeira, ...outras] = pessoas;
  if (outras.length === 0) return carregarDadosDoMes(primeira, ano, mes);
  const porPessoa = await Promise.all(
    pessoas.map(async (pessoa) => ({ pessoa, dados: await carregarDadosDoMes(pessoa, ano, mes) })),
  );
  return juntarDados(porPessoa, competenciaDe(ano, mes));
}

/** Usado pela Gestão Financeira e pelo resumo da tela inicial. */
export async function carregarDadosDoMes(pessoa: PessoaDasFinancas, ano: number, mes: number): Promise<DadosDoMes> {
  const inicio = idxParaRef(mesIdx({ ano, mes }) - 11);
  const anosJanela = [...new Set([inicio.ano, ano])];
  const [lancamentos, contas, renda, parcelasCartao, despesasAnos, faturas] = await Promise.all([
    contasService.lancamentos(pessoa.id, competenciaDe(inicio.ano, inicio.mes), competenciaDe(ano, mes)),
    contasService.listar(pessoa.id),
    rendaService.obter(ano, mes, pessoa.id).catch(() => null),
    comprasService.parcelasDoMes(ano, mes, pessoa.nome),
    Promise.all(anosJanela.map((a) => despesasService.doAno(String(a), pessoa.nome).then((r) => [a, r] as const))),
    faturaService.listar(pessoa.id, competenciaDe(ano, mes), competenciaDe(ano, mes)),
  ]);
  const cartaoPorMes = new Map<number, number>();
  despesasAnos.forEach(([a, porMes]) =>
    Object.entries(porMes).forEach(([m, d]) => {
      cartaoPorMes.set(mesIdx({ ano: a, mes: Number(m) }), Number(d?.valorMes) || 0);
    }),
  );
  return {
    lancamentos,
    contas,
    parcelasCartao,
    cartaoPorMes,
    renda: renda?.valor ?? null,
    rendaHerdada: Boolean(renda?.herdada),
    rendaDoCadastro: Boolean(renda?.doCadastro),
    rendaIndisponivel: renda === null,
    faturas,
    donos: new Map(),
    porPessoa: [],
  };
}
