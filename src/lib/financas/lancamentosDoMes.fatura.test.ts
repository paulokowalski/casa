import { describe, expect, it } from 'vitest';
import { fatura } from '../../test/fabricas';
import { comFaturaPaga } from './lancamentosDoMes';

describe('comFaturaPaga', () => {
  const azul = fatura({ cartaoId: 'azul' });
  const verde = fatura({ cartaoId: 'verde' });

  it('muda só a fatura daquele cartão', () => {
    expect(comFaturaPaga({ faturas: [azul, verde] }, azul, true)).toEqual({
      faturas: [{ ...azul, paga: true }, verde],
    });
  });

  it('não mexe no mesmo cartão em outro mês nem quando ainda não há dados', () => {
    const outroMes = { ...azul, competencia: '2026-04' };
    expect(comFaturaPaga({ faturas: [outroMes] }, azul, true)).toEqual({ faturas: [outroMes] });
    expect(comFaturaPaga(null, azul, true)).toBeNull();
  });
});
