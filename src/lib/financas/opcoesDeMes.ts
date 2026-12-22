import type { Item } from '../../types/financas';
import { MONTHS_PT, capitalize } from '../../utils/format';

export const opcoesDeMes = (meses: Item[]) =>
  meses.map(({ codigo, descricao }) => {
    const nome = MONTHS_PT[Number(codigo) - 1];
    return { value: codigo, label: nome ? capitalize(nome) : descricao };
  });
