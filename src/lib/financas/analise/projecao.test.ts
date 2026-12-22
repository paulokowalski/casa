import { describe, expect, it } from 'vitest';
import type { CompraRegistro } from '../../../types/financas';
import { mesIdx } from '../parcelas';
import { projetar } from './projecao';

const compra = (campos: Partial<CompraRegistro>): CompraRegistro => ({
  id: 'r',
  nomeProduto: 'Compra',
  valorProduto: 100,
  dataCompra: '2026-03-02',
  primeiraFatura: '2026-04',
  numeroParcelas: 1,
  nomePessoaCompra: 'Fulano',
  nomeCartao: 'Nubank',
  ...campos,
});

const ABR = mesIdx({ ano: 2026, mes: 4 });

describe('projetar', () => {
  it('põe os centavos que sobram na primeira parcela, como a API', () => {
    const p = projetar([compra({ valorProduto: 100.05, numeroParcelas: 6 })]);
    expect(p.porMes[ABR]).toBe(16.7);
    expect([1, 2, 3, 4, 5].map((k) => p.porMes[ABR + k])).toEqual([16.67, 16.67, 16.67, 16.67, 16.67]);
    expect(p.parceladoPorMes[ABR]).toBe(16.7);
  });

  it('marca o término no mês da última parcela, inclusive na virada do ano', () => {
    const p = projetar([compra({ nomeProduto: 'TV [CANCELADA 2/6]', primeiraFatura: '2026-12', numeroParcelas: 3 })]);
    const fim = mesIdx({ ano: 2027, mes: 2 });
    expect(p.terminos[fim]).toEqual([{ nome: 'TV', valorParcela: 33.33 }]);
    expect(p.porMes[mesIdx({ ano: 2026, mes: 12 })]).toBe(33.34);
  });

  it.each([
    ['no mês da compra', '2026-12', 2026, 12],
    ['no mês seguinte', '2027-01', 2027, 1],
    ['dois meses depois', '2027-02', 2027, 2],
  ])('começa na fatura guardada: %s', (_, primeiraFatura, ano, mes) => {
    const p = projetar([
      compra({ dataCompra: '2026-12-27', primeiraFatura, valorProduto: 200, numeroParcelas: 2, nomeProduto: 'TV' }),
    ]);
    const inicio = mesIdx({ ano, mes });
    expect(p.porMes).toEqual({ [inicio]: 100, [inicio + 1]: 100 });
    expect(p.terminos).toEqual({ [inicio + 1]: [{ nome: 'TV', valorParcela: 100 }] });
  });

  it('compra à vista entra no total mas não no parcelado nem nos términos', () => {
    const p = projetar([compra({})]);
    expect(p.porMes[ABR]).toBe(100);
    expect(p.parceladoPorMes[ABR]).toBeUndefined();
    expect(p.terminos).toEqual({});
  });
});
