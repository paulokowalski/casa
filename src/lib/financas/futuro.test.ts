import { describe, expect, it } from 'vitest';
import { barraDoTopo } from './futuro';

describe('barraDoTopo', () => {
  it('com parcela no mês, a barra de cima é a das parcelas', () => {
    expect(barraDoTopo({ parcelas: 150 })).toBe('parcelas');
  });

  it('sem parcela, ou com crédito maior que as compras, é a das contas', () => {
    expect(barraDoTopo({ parcelas: 0 })).toBe('contas');
    expect(barraDoTopo({ parcelas: -20 })).toBe('contas');
  });
});
