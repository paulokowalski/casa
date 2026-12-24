import type { RotaPassagem, SeriePreco } from '../types/passagens';
import { formatDateTimeBR } from '../utils/format';

export type SituacaoDaRota =
  { tipo: 'alvo'; trecho: SeriePreco } | { tipo: 'queda'; trecho: SeriePreco; media: number; queda: number };

export const estaMonitorada = (rota: Pick<RotaPassagem, 'ativa' | 'vencida'>) => rota.ativa && !rota.vencida;

export const seriesDaRota = (historico: SeriePreco[] | undefined, rota: Pick<RotaPassagem, 'nome'>) =>
  historico?.filter((s) => s.rota === rota.nome) ?? [];

export const maisBaratos = (series: SeriePreco[]) =>
  [...series].sort((a, b) => Number(b.recente) - Number(a.recente) || a.ultimo.preco - b.ultimo.preco);

export const melhorPrecoDeAgora = (series: SeriePreco[]): SeriePreco | null =>
  maisBaratos(series.filter((s) => s.recente))[0] ?? null;

export function situacaoDaRota(
  rota: Pick<RotaPassagem, 'precoAlvo' | 'quedaPct'>,
  series: SeriePreco[],
): SituacaoDaRota | null {
  const melhor = melhorPrecoDeAgora(series);
  if (!melhor) return null;
  if (rota.precoAlvo && melhor.ultimo.preco <= rota.precoAlvo) return { tipo: 'alvo', trecho: melhor };
  return maiorQueda(rota.quedaPct, series);
}

function maiorQueda(quedaPct: number, series: SeriePreco[]): SituacaoDaRota | null {
  const quedas = series.flatMap((trecho) => {
    const { media, recente, ultimo } = trecho;
    if (!recente || !media || ultimo.preco > media * (1 - quedaPct / 100)) return [];
    return [{ tipo: 'queda' as const, trecho, media, queda: 1 - ultimo.preco / media }];
  });
  return quedas.sort((a, b) => b.queda - a.queda)[0] ?? null;
}

export const mensagemSemPrecoNovo = (desde: string) =>
  `O robô está rodando, mas não acha preços desde ${formatDateTimeBR(desde)}.`;
