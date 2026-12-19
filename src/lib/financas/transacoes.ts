import type { Parcela } from '../../types/financas';
import { arred, lerCancelamento, normalizar, somar } from './parcelas';
import type { Tone } from '../../styles/tokens';
import { capitalize, formatCurrency, formatDateBR, paraBusca } from '../../utils/format';

export type FiltroRapido = 'parceladas' | 'ultima' | 'canceladas' | 'estornos';

export interface FiltrosTransacoes {
  busca?: string;
  rapidos?: readonly FiltroRapido[];
  categoria?: string | null;
}

/** Categoria usada para agrupar e filtrar: sem espaços nas pontas, em maiúsculas. */
export const categoriaDe = (p: Parcela): string => normalizar(p.categoria) || 'SEM CATEGORIA';

export const ehUltimaParcela = (p: Parcela): boolean =>
  p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela;

/** Tem mais de uma parcela, ou é uma parcelada que foi cancelada. */
export const temParcelas = (p: Parcela): boolean => p.numeroTotalParcela > 1 || Boolean(lerCancelamento(p.nomeCompra));

/** As parcelas que passam na busca, nos filtros rápidos e na categoria escolhida. */
export function filtrarTransacoes(parcelas: readonly Parcela[], filtros: FiltrosTransacoes): Parcela[] {
  const termo = paraBusca(filtros.busca ?? '');
  const rapidos = filtros.rapidos ?? [];
  const categoria = filtros.categoria ? normalizar(filtros.categoria) : null;
  return parcelas.filter((p) => {
    if (categoria && categoriaDe(p) !== categoria) return false;
    if (termo && !paraBusca(`${p.nomeCompra} ${p.nomeCartao} ${p.categoria ?? ''}`).includes(termo)) return false;
    if (rapidos.includes('parceladas') && p.numeroTotalParcela <= 1) return false;
    if (rapidos.includes('ultima') && !ehUltimaParcela(p)) return false;
    if (rapidos.includes('canceladas') && !lerCancelamento(p.nomeCompra)) return false;
    if (rapidos.includes('estornos') && !(p.valorParcela < 0)) return false;
    return true;
  });
}

export type AcaoTransacao = 'parcelas' | 'editar' | 'cancelar' | 'excluir';

export interface Selo {
  tom: Tone;
  texto: string;
}

export const totalDasParcelas = (parcelas: readonly Parcela[]): number =>
  parcelas.reduce((total, p) => total + (Number(p.valorParcela) || 0), 0);

export const alternarFiltro = (atuais: readonly FiltroRapido[], filtro: FiltroRapido): FiltroRapido[] =>
  atuais.includes(filtro) ? atuais.filter((f) => f !== filtro) : [...atuais, filtro];

export const quantidadeDeLancamentos = (quantidade: number): string =>
  `${quantidade} lançamento${quantidade === 1 ? '' : 's'}`;

export function textoSemTransacoes(totalNoPeriodo: number): string {
  return totalNoPeriodo === 0 ? 'Nenhuma transação no período.' : 'Nenhuma transação com esses filtros.';
}

export function restanteDaParcela(p: Parcela): string {
  return p.numeroTotalParcela > 1 ? formatCurrency(p.valorFaltante) : '—';
}

export function selosDaParcela(p: Parcela, recorrente: boolean): Selo[] {
  const cancelamento = lerCancelamento(p.nomeCompra);
  const selos: (Selo | false)[] = [
    cancelamento !== null && { tom: 'error', texto: `Cancelada ${cancelamento.pagas}/${cancelamento.totalOriginal}` },
    ehUltimaParcela(p) && !cancelamento && { tom: 'success', texto: 'Última' },
    p.valorParcela < 0 && { tom: 'success', texto: 'Estorno' },
    recorrente && { tom: 'violet', texto: 'Recorrente' },
  ];
  return selos.filter((selo): selo is Selo => selo !== false);
}

export function acoesDaParcela(p: Parcela): AcaoTransacao[] {
  return temParcelas(p) ? ['parcelas', 'editar', 'cancelar', 'excluir'] : ['editar', 'excluir'];
}

export function detalheNoCelular(p: Parcela): string {
  return [
    capitalize(p.nomeCartao),
    p.categoria && capitalize(p.categoria),
    formatDateBR(p.dataCompra),
    p.numeroTotalParcela > 1 && `${p.numeroParcela}/${p.numeroTotalParcela}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export interface ComposicaoDoMes {
  total: number;
  aVista: number;
  qtdAVista: number;
  parcelado: number;
  qtdParcelas: number;
}

/** Quanto do mês foi à vista (1 parcela) e quanto veio de parcelamentos, em centavos fechados. */
export function composicaoDoMes(parcelas: readonly Parcela[]): ComposicaoDoMes {
  const valor = (p: Parcela) => Number(p.valorParcela) || 0;
  const aVista = parcelas.filter((p) => p.numeroTotalParcela <= 1);
  const parceladas = parcelas.filter((p) => p.numeroTotalParcela > 1);
  const total = somar(parcelas.map(valor));
  const parcelado = somar(parceladas.map(valor));
  return {
    total,
    aVista: arred(total - parcelado),
    qtdAVista: aVista.length,
    parcelado,
    qtdParcelas: parceladas.length,
  };
}
