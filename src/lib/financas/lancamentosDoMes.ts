import type { Fatura, Lancamento, LancamentoInput } from '../../types/contas';

type ComLancamentos = { lancamentos: Lancamento[] };

export const mudaSoAPaga = (input: LancamentoInput) => input.paga !== undefined && input.valor === undefined;

export function comLancamentoPago<T extends ComLancamentos>(dados: T | null, id: string, paga: boolean): T | null {
  if (!dados) return dados;
  return { ...dados, lancamentos: dados.lancamentos.map((l) => (l.id === id ? { ...l, paga } : l)) };
}

export function comLancamentoTrocado<T extends ComLancamentos>(dados: T | null, atualizado: Lancamento): T | null {
  if (!dados) return dados;
  return { ...dados, lancamentos: dados.lancamentos.map((l) => (l.id === atualizado.id ? atualizado : l)) };
}

export function comFaturaPaga<T extends { faturas: Fatura[] }>(
  dados: T | null,
  { cartaoId, competencia }: Pick<Fatura, 'cartaoId' | 'competencia'>,
  paga: boolean,
): T | null {
  if (!dados) return dados;
  return {
    ...dados,
    faturas: dados.faturas.map((f) => (f.cartaoId === cartaoId && f.competencia === competencia ? { ...f, paga } : f)),
  };
}
