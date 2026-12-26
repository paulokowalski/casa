import { StatusPill } from '../ui/StatusPill';
import { comparacaoComAMedia, type ValorComparado } from '../../lib/compras';

export function DiferencaDaMedia({ compra }: Readonly<{ compra: ValorComparado }>) {
  const { texto, tom } = comparacaoComAMedia(compra);
  return (
    <StatusPill tone={tom} size="sm">
      {texto}
    </StatusPill>
  );
}
