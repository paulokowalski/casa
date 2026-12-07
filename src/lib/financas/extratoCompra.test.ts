import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { dataDaParcela, montarExtratoCompra } from './extratoCompra';

describe('dataDaParcela', () => {
  it('cai no mesmo dia N meses depois, atravessando o ano', () => {
    expect(dataDaParcela('2026-03-15', 1)).toBe('2026-04-15');
    expect(dataDaParcela('2026-11-15', 3)).toBe('2027-02-15');
  });

  it('vai para o fim do mês quando o dia não existe', () => {
    expect(dataDaParcela('2026-01-31', 1)).toBe('2026-02-28');
    expect(dataDaParcela('2027-01-31', 13)).toBe('2028-02-29');
    expect(dataDaParcela('2026-01-31', 2)).toBe('2026-03-31');
  });

  it('devolve o texto como veio quando a data é inválida', () => {
    expect(dataDaParcela('ontem', 1)).toBe('ontem');
  });
});

describe('montarExtratoCompra', () => {
  it('lista todas as parcelas com a situação de cada uma em relação ao mês atual', () => {
    const e = montarExtratoCompra(
      parcela({ dataCompra: '2026-01-10', numeroTotalParcela: 4, valorTotal: 400, categoria: 'casa' }),
      '2026-03',
    );
    expect(e.parcelas.map((p) => [p.numero, p.competencia, p.situacao])).toEqual([
      [1, '2026-02', 'COBRADA'],
      [2, '2026-03', 'NESTE_MES'],
      [3, '2026-04', 'A_COBRAR'],
      [4, '2026-05', 'A_COBRAR'],
    ]);
    expect(e).toMatchObject({ valorParcela: 100, valorCompra: 400, arredondamento: 0, cancelada: false });
    expect(e.categoria).toBe('casa');
  });

  it('mostra os centavos que a divisão deixou de fora', () => {
    const e = montarExtratoCompra(parcela({ numeroTotalParcela: 3, valorTotal: 100 }), '2026-03');
    expect(e.valorParcela).toBe(33.33);
    expect(e.valorCompra).toBe(99.99);
    expect(e.arredondamento).toBe(0.01);
  });

  it('compra cancelada mostra o total original e marca as parcelas que saíram', () => {
    const e = montarExtratoCompra(
      parcela({
        nomeCompra: 'TV [CANCELADA 2/5]',
        dataCompra: '2026-01-10',
        numeroTotalParcela: 2,
        valorTotal: 200,
      }),
      '2026-03',
    );
    expect(e).toMatchObject({ nome: 'TV', cancelada: true, totalParcelas: 5, parcelasMantidas: 2, valorCompra: 500 });
    expect(e.parcelas.map((p) => p.situacao)).toEqual(['COBRADA', 'NESTE_MES', 'CANCELADA', 'CANCELADA', 'CANCELADA']);
    expect(e.arredondamento).toBe(0);
  });

  it('sem categoria fica nulo', () => {
    expect(montarExtratoCompra(parcela({ categoria: '' }), '2026-03').categoria).toBeNull();
  });
});
