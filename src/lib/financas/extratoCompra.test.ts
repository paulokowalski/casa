import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { dataDaParcela, montarExtratoCompra } from './extratoCompra';

describe('dataDaParcela', () => {
  it('cai no mesmo dia N meses depois, atravessando o ano', () => {
    expect(dataDaParcela('2026-03-15', '2026-04', 1)).toBe('2026-04-15');
    expect(dataDaParcela('2026-11-15', '2026-12', 3)).toBe('2027-02-15');
  });

  it('vai para o fim do mês quando o dia não existe', () => {
    expect(dataDaParcela('2026-01-31', '2026-02', 1)).toBe('2026-02-28');
    expect(dataDaParcela('2027-01-31', '2027-02', 13)).toBe('2028-02-29');
    expect(dataDaParcela('2026-01-31', '2026-02', 2)).toBe('2026-03-31');
  });

  it('devolve o texto como veio quando a data é inválida', () => {
    expect(dataDaParcela('ontem', '2026-02', 1)).toBe('ontem');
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
    expect(e).toMatchObject({ valorParcela: 100, valorCompra: 400, centavosNaPrimeira: 0, cancelada: false });
    expect(e.categoria).toBe('casa');
  });

  it('a primeira parcela leva os centavos e o total fecha o valor da compra', () => {
    const e = montarExtratoCompra(parcela({ numeroTotalParcela: 3, valorTotal: 100 }), '2026-03');
    expect(e.parcelas.map((p) => p.valor)).toEqual([33.34, 33.33, 33.33]);
    expect(e.valorParcela).toBe(33.33);
    expect(e.valorCompra).toBe(100);
    expect(e.centavosNaPrimeira).toBe(0.01);
  });

  it('compra cancelada com o valor guardado mostra as parcelas e o total originais', () => {
    const e = montarExtratoCompra(
      parcela({ nomeCompra: 'NOTEBOOK [CANCELADA 2/6 DE 100,05]', numeroTotalParcela: 2, valorTotal: 33.37 }),
      '2026-03',
    );
    expect(e.parcelas.map((p) => p.valor)).toEqual([16.69, 16.68, 16.67, 16.67, 16.67, 16.67]);
    expect(e).toMatchObject({ valorCompra: 100.05, valorParcela: 16.67, totalParcelas: 6, parcelasMantidas: 2 });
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
    expect(e.centavosNaPrimeira).toBe(0);
  });

  it('sem categoria fica nulo', () => {
    expect(montarExtratoCompra(parcela({ categoria: '' }), '2026-03').categoria).toBeNull();
  });

  it.each([
    ['no mês da compra', '2026-12', ['2026-12-31', '2027-01-31', '2027-02-28']],
    ['no mês seguinte', '2027-01', ['2027-01-31', '2027-02-28', '2027-03-31']],
    ['dois meses depois', '2027-02', ['2027-02-28', '2027-03-31', '2027-04-30']],
  ])('começa na fatura guardada: %s', (_, primeiraFatura, datas) => {
    const e = montarExtratoCompra(
      parcela({ dataCompra: '2026-12-31', primeiraFatura, numeroTotalParcela: 3, valorTotal: 300 }),
      '2027-02',
    );
    expect(e.parcelas.map((p) => p.data)).toEqual(datas);
    expect(e.parcelas[0].competencia).toBe(primeiraFatura);
  });
});
