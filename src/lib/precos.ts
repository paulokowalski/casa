import type { OfertaPreco, ProdutoMonitorado } from '../types/precos';
import { formatCurrency } from '../utils/format';

export type SituacaoDoProduto = { tipo: 'alvo'; preco: number } | { tipo: 'queda'; queda: number };

export function situacaoDoProduto({ ativo, resumo, precoAlvo, quedaPct }: ProdutoMonitorado): SituacaoDoProduto | null {
  if (!ativo || !resumo?.recente) return null;
  const { preco } = resumo.ultimo;
  const media = resumo.media30Dias;
  if (precoAlvo && preco <= precoAlvo) return { tipo: 'alvo', preco };
  if (media && preco <= media * (1 - quedaPct / 100))
    return { tipo: 'queda', queda: Math.round((1 - preco / media) * 100) };
  return null;
}

export const brl = (v: number) => formatCurrency(v, Number.isInteger(v));

export const precoNaHora = ({ cashback, preco }: OfertaPreco): number => cashback?.precoCheio ?? preco;

export function maisBaratoQueOPago({ ativo, resumo, vigia }: ProdutoMonitorado): OfertaPreco | null {
  if (!ativo || !vigia || !resumo?.recente) return null;
  const maisBarata = [resumo.ultimo, ...resumo.fontes].reduce((a, b) => (precoNaHora(b) < precoNaHora(a) ? b : a));
  return precoNaHora(maisBarata) < vigia.valorPago ? maisBarata : null;
}
