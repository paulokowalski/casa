import type { Parcela } from '../../types/financas';
import { mesIdx, partesData } from './parcelas';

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
