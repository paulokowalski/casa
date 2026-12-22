import type { CompraRegistro, Parcela } from '../../types/financas';
import { paraBusca } from '../../utils/format';
import { nomeSemMarcacao } from './parcelas';

const MAXIMO_DE_COMPRAS = 20;

const LETRAS_PARA_BUSCAR = 2;

export function comprasDeOutrosMeses(
  registros: readonly CompraRegistro[],
  parcelasMes: readonly Parcela[],
  busca: string,
): CompraRegistro[] {
  const termo = paraBusca(busca);
  if (termo.length < LETRAS_PARA_BUSCAR) return [];
  const doMes = new Set(parcelasMes.map((p) => p.id));
  return registros
    .filter((c) => !doMes.has(c.id) && paraBusca(nomeSemMarcacao(c.nomeProduto)).includes(termo))
    .sort((a, b) => b.dataCompra.localeCompare(a.dataCompra));
}

export function resumoDeOutrosMeses(compras: readonly CompraRegistro[]) {
  return {
    titulo: `Em outros meses (${compras.length})`,
    aviso: compras.length > MAXIMO_DE_COMPRAS ? `Mostrando as ${MAXIMO_DE_COMPRAS} mais recentes` : undefined,
    visiveis: compras.slice(0, MAXIMO_DE_COMPRAS),
  };
}
