import type { RotaPassagem, SeriePreco } from '../types/passagens';

export type SituacaoDaRota =
  { tipo: 'alvo'; trecho: SeriePreco } | { tipo: 'queda'; trecho: SeriePreco; media: number; queda: number };

export const maisBaratos = (series: SeriePreco[]) => [...series].sort((a, b) => a.ultimo.preco - b.ultimo.preco);

export const totalDeBuscas = (series: SeriePreco[]) => series.reduce((total, s) => total + s.buscas, 0);

export function mediaPesadaPelasBuscas(series: SeriePreco[]): number {
  const buscas = totalDeBuscas(series);
  return buscas ? series.reduce((total, s) => total + s.media * s.buscas, 0) / buscas : 0;
}

export function situacaoDaRota(
  rota: Pick<RotaPassagem, 'precoAlvo' | 'quedaPct'>,
  series: SeriePreco[],
): SituacaoDaRota | null {
  if (series.length === 0) return null;
  const trecho = maisBaratos(series)[0];
  const { preco } = trecho.ultimo;
  if (rota.precoAlvo && preco <= rota.precoAlvo) return { tipo: 'alvo', trecho };
  const media = mediaPesadaPelasBuscas(series);
  if (media && preco <= media * (1 - rota.quedaPct / 100))
    return { tipo: 'queda', trecho, media, queda: 1 - preco / media };
  return null;
}
