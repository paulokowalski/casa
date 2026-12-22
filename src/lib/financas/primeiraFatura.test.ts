import { describe, expect, it } from 'vitest';
import { calcularPrimeiraFatura, faturaDoIdx, idxDaFatura, opcoesDeFatura, rotuloDaFatura } from './primeiraFatura';

describe('calcularPrimeiraFatura', () => {
  it.each([
    [25, 5, '2026-12-24', '2027-01'],
    [25, 5, '2026-12-25', '2027-02'],
    [25, 5, '2026-12-27', '2027-02'],
    [3, 10, '2026-12-02', '2026-12'],
    [3, 10, '2026-12-03', '2027-01'],
    [10, 10, '2026-12-09', '2027-01'],
    [31, 10, '2027-02-27', '2027-03'],
    [31, 10, '2027-02-28', '2027-04'],
    [31, 10, '2028-02-28', '2028-03'],
    [31, 10, '2028-02-29', '2028-04'],
    [null, 10, '2026-12-27', '2027-01'],
    [25, null, '2026-12-27', '2027-01'],
  ])('fecha %s, vence %s, compra em %s: fatura de %s', (diaFechamento, diaVencimento, compra, fatura) => {
    expect(calcularPrimeiraFatura(compra, { diaFechamento, diaVencimento })).toBe(fatura);
  });

  it('sem cartão escolhido usa o mês seguinte', () => {
    expect(calcularPrimeiraFatura('2026-12-27', undefined)).toBe('2027-01');
  });

  it('data vazia ou inválida não tem fatura', () => {
    expect(calcularPrimeiraFatura('', undefined)).toBeNull();
    expect(calcularPrimeiraFatura('ontem', undefined)).toBeNull();
  });
});

describe('idxDaFatura e faturaDoIdx', () => {
  it('são inversas, inclusive na virada do ano', () => {
    const dezembro = idxDaFatura('2026-12');
    expect(dezembro).toBe(2026 * 12 + 11);
    expect(faturaDoIdx(2026 * 12 + 11)).toBe('2026-12');
    expect(faturaDoIdx(2026 * 12 + 12)).toBe('2027-01');
  });

  it('texto vazio não tem índice', () => {
    expect(idxDaFatura('')).toBeNull();
  });
});

describe('opcoesDeFatura', () => {
  it('vai do mês da compra até 3 meses depois', () => {
    expect(opcoesDeFatura('2026-12-27', '2027-02')).toEqual([
      { valor: '2026-12', rotulo: 'Dezembro de 2026' },
      { valor: '2027-01', rotulo: 'Janeiro de 2027' },
      { valor: '2027-02', rotulo: 'Fevereiro de 2027' },
      { valor: '2027-03', rotulo: 'Março de 2027' },
    ]);
  });

  it('acrescenta a fatura atual, em ordem, quando ela está fora do intervalo', () => {
    expect(
      opcoesDeFatura('2026-12-27', '2027-08')
        .map((o) => o.valor)
        .at(-1),
    ).toBe('2027-08');
    expect(opcoesDeFatura('2026-12-27', '2026-10').map((o) => o.valor)[0]).toBe('2026-10');
  });

  it('sem data mostra só a fatura atual', () => {
    expect(opcoesDeFatura('', '2027-02')).toEqual([{ valor: '2027-02', rotulo: 'Fevereiro de 2027' }]);
  });
});

describe('rotuloDaFatura', () => {
  it('escreve o mês por extenso', () => {
    expect(rotuloDaFatura('2027-02')).toBe('fevereiro de 2027');
  });
});
