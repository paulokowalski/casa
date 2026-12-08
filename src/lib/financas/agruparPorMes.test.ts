import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { agruparPorMes } from './agruparPorMes';
import { mesIdx } from './parcelas';

describe('agruparPorMes', () => {
  it('separa pelo mês da parcela, virando o ano', () => {
    const dez = parcela({ id: 'a', dataParcela: '2026-12-31' });
    const jan1 = parcela({ id: 'b', dataParcela: '2027-01-01' });
    const jan2 = parcela({ id: 'c', dataParcela: '2027-01-20' });
    const porMes = agruparPorMes([dez, jan1, jan2]);
    expect([...porMes.keys()]).toEqual([mesIdx({ ano: 2026, mes: 12 }), mesIdx({ ano: 2027, mes: 1 })]);
    expect(porMes.get(mesIdx({ ano: 2027, mes: 1 }))?.map((p) => p.id)).toEqual(['b', 'c']);
  });

  it('parcela sem data fica de fora', () => {
    expect(agruparPorMes([parcela({ dataParcela: '' })]).size).toBe(0);
  });
});
