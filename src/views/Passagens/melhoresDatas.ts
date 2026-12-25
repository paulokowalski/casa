import { maisBaratos } from '../../lib/passagens';
import type { SeriePreco } from '../../types/passagens';
import { diasEntre } from '../Agenda/calendario';

export const DATAS_VISIVEIS = 12;

const porData = (a: SeriePreco, b: SeriePreco) => a.ida.localeCompare(b.ida);

export function menorPrecoDeCadaIda(series: SeriePreco[]): SeriePreco[] {
  const porIda = new Map<string, SeriePreco>();
  for (const s of maisBaratos(series.filter((serie) => serie.recente))) {
    if (!porIda.has(s.ida)) porIda.set(s.ida, s);
  }
  return [...porIda.values()].sort((a, b) => a.ultimo.preco - b.ultimo.preco || porData(a, b));
}

export const emOrdemDeData = (porPreco: SeriePreco[], limite: number): SeriePreco[] =>
  porPreco.slice(0, limite).sort(porData);

export function entreAsMaisBaratas(serie: SeriePreco, porPreco: SeriePreco[]): boolean {
  const limite = porPreco[0].ultimo.preco * 105;
  const estaPerto = (s: SeriePreco) => s.ultimo.preco * 100 <= limite;
  return estaPerto(serie) && !porPreco.every(estaPerto);
}

export function duracaoDaViagem({ ida, volta }: Pick<SeriePreco, 'ida' | 'volta'>): string {
  if (!volta) return 'só ida';
  const dias = diasEntre(ida, volta);
  if (dias === 0) return 'volta no mesmo dia';
  return dias === 1 ? '1 dia' : `${dias} dias`;
}
