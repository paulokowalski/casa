import type { ProdutoMonitorado } from '../types/precos';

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
