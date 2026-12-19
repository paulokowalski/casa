import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { agruparPorMes, mesesAPartirDe } from './agruparPorMes';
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

describe('mesesAPartirDe', () => {
  const MAR = mesIdx({ ano: 2026, mes: 3 });

  it('monta a quantidade pedida de meses seguidos, com lista vazia no mês sem parcela', () => {
    const porMes = agruparPorMes([parcela({ id: 'a', dataParcela: '2026-04-05' })]);
    const meses = mesesAPartirDe(porMes, MAR, 3);
    expect(meses.map((m) => m.idx)).toEqual([MAR, MAR + 1, MAR + 2]);
    expect(meses.map((m) => m.parcelas.map((p) => p.id))).toEqual([[], ['a'], []]);
  });

  it('atravessa a virada do ano', () => {
    const porMes = agruparPorMes([parcela({ id: 'jan', dataParcela: '2027-01-10' })]);
    const meses = mesesAPartirDe(porMes, mesIdx({ ano: 2026, mes: 12 }), 2);
    expect(meses[1]).toEqual({
      idx: mesIdx({ ano: 2027, mes: 1 }),
      parcelas: [expect.objectContaining({ id: 'jan' })],
    });
  });

  it('quantidade zero não monta nenhum mês', () => {
    expect(mesesAPartirDe(new Map(), MAR, 0)).toEqual([]);
  });
});
