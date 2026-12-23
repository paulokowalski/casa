export const CASA = 'casa';

interface QuemPede {
  pedido: string | null;
  usuarioId: number;
  isAdmin: boolean;
}

export interface PessoasDaVisao<P> {
  casa: boolean;
  pessoas: P[];
  naUrl: string | number | null;
}

export const existeVisaoDaCasa = (isAdmin: boolean, pessoas: readonly unknown[]): boolean =>
  isAdmin && pessoas.length > 1;

export function pessoasDaVisao<P extends { id: number }>(
  todas: P[],
  { pedido, usuarioId, isAdmin }: QuemPede,
): PessoasDaVisao<P> {
  if (!isAdmin) return { casa: false, pessoas: todas.filter((p) => p.id === usuarioId), naUrl: null };
  if (pedido === CASA && existeVisaoDaCasa(isAdmin, todas)) return { casa: true, pessoas: todas, naUrl: CASA };

  const idPedido = Number(pedido) || usuarioId;
  if (todas.length === 0) return { casa: false, pessoas: [], naUrl: pedido === CASA ? CASA : idPedido };
  const pessoa = todas.find((p) => p.id === idPedido) ?? todas[0];
  return { casa: false, pessoas: [pessoa], naUrl: pessoa.id };
}
