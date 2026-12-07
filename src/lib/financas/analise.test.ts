import { describe, expect, it } from 'vitest';
import { mesIdx } from './parcelas';
import { simularCompra, type Analise } from './analise';

const MAR = mesIdx({ ano: 2026, mes: 3 });
const ABR = MAR + 1;
const MAI = MAR + 2;

const analise = {
  projecaoMapa: { [MAR]: 300, [ABR]: 300, [MAI]: 100 },
  terminosPorMes: { [ABR]: [{ nome: 'TV', valorParcela: 200 }] },
} as unknown as Analise;

describe('simularCompra', () => {
  it('a primeira parcela cai no mês seguinte ao da compra', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', 800);
    expect(s).toMatchObject({
      valorParcela: 100,
      primeiraIdx: MAR,
      ultimaIdx: MAI,
      comprometidoAntes: 300,
      comprometidoDepois: 400,
      pctOrcamentoAntes: 300 / 800,
      pctOrcamentoDepois: 0.5,
    });
  });

  it('sugere esperar o mês em que outras parcelas terminam', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', null);
    expect(s?.sugestao).toEqual({ compraIdx: ABR, nomes: ['TV'] });
  });

  it('compra à vista não tem sugestão', () => {
    expect(simularCompra(analise, 300, 1, '2026-02-10', null)?.sugestao).toBeNull();
  });

  it('sem orçamento não há percentual', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', 0);
    expect(s?.pctOrcamentoAntes).toBeNull();
    expect(s?.pctOrcamentoDepois).toBeNull();
  });

  it('recusa valor zerado ou data inválida', () => {
    expect(simularCompra(analise, 0, 3, '2026-02-10', null)).toBeNull();
    expect(simularCompra(analise, -5, 3, '2026-02-10', null)).toBeNull();
    expect(simularCompra(analise, 300, 3, '', null)).toBeNull();
  });

  it('mês sem nada comprometido conta como zero', () => {
    const s = simularCompra(analise, 120, 1, '2026-08-01', null);
    expect(s).toMatchObject({ comprometidoAntes: 0, comprometidoDepois: 120 });
  });
});
