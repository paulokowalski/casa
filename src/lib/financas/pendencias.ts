import type { Competencia, Fatura, Lancamento } from '../../types/contas';
import { ultimoDiaDoMes } from './apoioDaVisao';
import { nomesJuntos, unirFaturas } from './dadosDaCasa';
import { competenciaDe } from './dadosDoMes';
import { idxParaRef, mesIdx } from './parcelas';

const MESES_PARA_TRAS = 12;

export interface Pendencia {
  chave: string;
  tipo: 'conta' | 'fatura';
  descricao: string;
  valor: number;
  vencimento: string;
  semVencimento: boolean;
  competencia: Competencia;
  pessoas?: string;
  alvo: { lancamentoId: string; contaId: string } | { cartaoId: string };
}

type CargaQueJaTrazOPagamento = number;

export type Marcadas = Readonly<Record<string, CargaQueJaTrazOPagamento | null>>;

const daConta = (l: Lancamento): Pendencia => ({
  chave: `conta-${l.id}`,
  tipo: 'conta',
  descricao: l.descricao,
  valor: l.valor,
  vencimento: l.vencimento,
  semVencimento: false,
  competencia: l.competencia,
  alvo: { lancamentoId: l.id, contaId: l.contaId },
});

const daFatura = (f: Fatura): Pendencia => ({
  chave: `fatura-${f.cartaoId}-${f.competencia}`,
  tipo: 'fatura',
  descricao: `Fatura ${f.cartao}`,
  valor: f.total,
  vencimento: f.vencimento ?? ultimoDiaDoMes(f.competencia),
  semVencimento: f.vencimento === null,
  competencia: f.competencia,
  alvo: { cartaoId: f.cartaoId },
});

export function pendenciasDe(lancamentos: Lancamento[], faturas: Fatura[]): Pendencia[] {
  return [...lancamentos.filter((l) => !l.paga).map(daConta), ...faturas.filter((f) => !f.paga).map(daFatura)]
    .filter((p) => p.valor > 0)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

export interface AbertasDeUmaPessoa {
  nome: string;
  lancamentos: Lancamento[];
  faturas: Fatura[];
}

export function pendenciasDaCasa(porPessoa: AbertasDeUmaPessoa[]): Pendencia[] {
  const nomesDe = (chave: string) =>
    porPessoa
      .filter(({ lancamentos, faturas }) =>
        [...lancamentos.map(daConta), ...faturas.map(daFatura)].some((p) => p.chave === chave),
      )
      .map(({ nome }) => nome);
  return pendenciasDe(
    porPessoa.flatMap((p) => p.lancamentos),
    unirFaturas(porPessoa.flatMap((p) => p.faturas)),
  ).map((p) => ({ ...p, pessoas: nomesJuntos(nomesDe(p.chave)) }));
}

export const atrasadasEm = (pendencias: Pendencia[], hoje: string): Pendencia[] =>
  pendencias.filter((p) => p.vencimento < hoje);

export function periodoDasPendencias(hoje: Date): { de: Competencia; ate: Competencia } {
  const atual = mesIdx({ ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 });
  const de = idxParaRef(atual - MESES_PARA_TRAS);
  const ate = idxParaRef(atual + 1);
  return { de: competenciaDe(de.ano, de.mes), ate: competenciaDe(ate.ano, ate.mes) };
}

export function linkDaPendencia(p: Pendencia, pessoaId: number | null): string {
  const [ano, mes] = p.competencia.split('-').map(Number);
  const pessoa = pessoaId === null ? '' : `&pessoa=${pessoaId}`;
  return `/gestao-financeira?ano=${ano}&mes=${mes}${pessoa}`;
}

export function semAsMarcadas(pendencias: Pendencia[], marcadas: Marcadas, carga: number): Pendencia[] {
  return pendencias.filter((p) => {
    const cargaConfirmada = marcadas[p.chave];
    if (cargaConfirmada === undefined) return true;
    return cargaConfirmada !== null && carga >= cargaConfirmada;
  });
}
