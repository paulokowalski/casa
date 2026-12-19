import type { Parcela } from '../../types/financas';
import { mesIdx, partesData } from './parcelas';
import type { MesFuturo } from './proximosMeses';

/** Separa as parcelas pelo mês da data da parcela (índice de `mesIdx`); data inválida fica de fora. */
export function agruparPorMes(parcelas: Parcela[]): Map<number, Parcela[]> {
  const porMes = new Map<number, Parcela[]>();
  for (const p of parcelas) {
    const d = partesData(p.dataParcela);
    if (!d) continue;
    const i = mesIdx({ ano: d.ano, mes: d.mes });
    const lista = porMes.get(i);
    if (lista) lista.push(p);
    else porMes.set(i, [p]);
  }
  return porMes;
}

export function mesesAPartirDe(porMes: Map<number, Parcela[]>, primeiro: number, quantidade: number): MesFuturo[] {
  return Array.from({ length: quantidade }, (_, k) => primeiro + k).map((idx) => ({
    idx,
    parcelas: porMes.get(idx) ?? [],
  }));
}
