import type { ParcelaDaFatura } from '../../../types/cartoes';
import { formatCurrency, paraBusca } from '../../../utils/format';
import { doTipo, parcelas, somarValores, type Tipo } from './apoio';

export interface FiltroDasCompras {
  busca: string;
  tipo: Tipo;
  pessoa: string;
}

export function maisRecentesPrimeiro(lista: ParcelaDaFatura[]): ParcelaDaFatura[] {
  return [...lista].sort((a, b) => b.dataCompra.localeCompare(a.dataCompra));
}

export function pessoasDasCompras(lista: ParcelaDaFatura[]): string[] {
  return [...new Set(lista.map((p) => p.pessoa))].sort();
}

export function estaFiltrando(filtro: FiltroDasCompras): boolean {
  return Boolean(filtro.busca || filtro.pessoa || filtro.tipo !== 'todas');
}

export function filtrarCompras(lista: ParcelaDaFatura[], filtro: FiltroDasCompras): ParcelaDaFatura[] {
  const termo = paraBusca(filtro.busca);
  return lista.filter(
    (p) =>
      doTipo(p, filtro.tipo) &&
      (!filtro.pessoa || p.pessoa === filtro.pessoa) &&
      (!termo || paraBusca(`${p.produto} ${p.pessoa}`).includes(termo)),
  );
}

export function resumoDasCompras(filtradas: ParcelaDaFatura[], todas: ParcelaDaFatura[], filtrando: boolean): string {
  if (!filtrando) return parcelas(todas.length);
  return `${filtradas.length} de ${todas.length} · ${formatCurrency(somarValores(filtradas))}`;
}

export function textoSemCompras(todas: ParcelaDaFatura[]): string {
  return todas.length === 0 ? 'Nenhuma compra nesta fatura.' : 'Nenhuma compra com esses filtros.';
}
