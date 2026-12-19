import type { FaturaDoCartao } from '../../../types/cartoes';
import { formatCurrency } from '../../../utils/format';
import { ALTURA_BARRAS, nomeMes, parcelas } from './apoio';

export type TomDaBarra = 'escolhida' | 'paga' | 'aberta' | 'vazia';

const ALTURA_MINIMA = 6;
const ALTURA_SEM_FATURA = 2;

export function totaisPorPessoa(fatura: FaturaDoCartao | undefined): [string, number][] {
  const totais = (fatura?.parcelas ?? []).reduce(
    (soma, p) => soma.set(p.pessoa, (soma.get(p.pessoa) ?? 0) + p.valor),
    new Map<string, number>(),
  );
  return [...totais.entries()].sort((a, b) => b[1] - a[1]);
}

export function maiorFatura(faturas: FaturaDoCartao[]): number {
  return Math.max(...faturas.map((f) => Math.abs(f.total)), 0) || 1;
}

export function alturaDaBarra(fatura: FaturaDoCartao | undefined, maior: number): number {
  if (!fatura) return ALTURA_SEM_FATURA;
  return Math.max(ALTURA_MINIMA, (Math.abs(fatura.total) / maior) * ALTURA_BARRAS);
}

export function dicaDaBarra(fatura: FaturaDoCartao | undefined, mes: number, ano: number): string {
  const doMes = `${nomeMes(mes)} de ${ano}`;
  if (!fatura) return `${doMes}: sem fatura`;
  const paga = fatura.paga ? ' · paga' : '';
  return `${doMes}: ${formatCurrency(fatura.total)} · ${parcelas(fatura.parcelas.length)}${paga}`;
}

export function tomDaBarra(fatura: FaturaDoCartao | undefined, escolhida: boolean): TomDaBarra {
  if (!fatura) return 'vazia';
  if (escolhida) return 'escolhida';
  return fatura.paga ? 'paga' : 'aberta';
}
