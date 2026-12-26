import { describe, expect, it } from 'vitest';
import { comparacaoComAMedia, erroDoValorPago } from './compras';

describe('valor pago', () => {
  it.each(['', '0,01', '1.234,50', '1.000.000', '900'])('"%s" não é erro', (digitado) => {
    expect(erroDoValorPago(digitado)).toBeNull();
  });

  it.each(['0', '0,00', '-1', '1.000.000,01', 'abc'])('"%s" diz a faixa', (digitado) => {
    expect(erroDoValorPago(digitado)).toBe('De 0,01 a 1.000.000. Ex.: 1.234,50');
  });
});

describe('comparação com a média da época', () => {
  it.each([
    [750, 1000, '25% abaixo da média da época', 'success'],
    [1100, 1000, '10% acima da média da época', 'warning'],
    [1000, 1000, 'na média da época', 'neutral'],
    [996, 1000, 'na média da época', 'neutral'],
    [1004, 1000, 'na média da época', 'neutral'],
    [995, 1000, '1% abaixo da média da época', 'success'],
  ])('pago %d com média %d', (valorPago, mediaDaEpoca, texto, tom) => {
    expect(comparacaoComAMedia({ valorPago, mediaDaEpoca })).toEqual({ texto, tom });
  });

  it('sem média diz que não havia', () => {
    expect(comparacaoComAMedia({ valorPago: 10, mediaDaEpoca: null })).toEqual({
      texto: 'sem média na época',
      tom: 'neutral',
    });
  });
});
