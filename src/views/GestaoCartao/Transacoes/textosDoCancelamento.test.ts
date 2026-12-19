import { describe, expect, it } from 'vitest';
import { idxDaData } from '../../../lib/financas/parcelas';
import { formatCurrency } from '../../../utils/format';
import {
  custoReal,
  pagasPermitidas,
  parteMantida,
  textoDasParcelas,
  textoDasRemovidas,
  textoDosMesesLivres,
} from './textosDoCancelamento';

describe('pagasPermitidas', () => {
  it('fica entre uma e o total menos uma', () => {
    expect(pagasPermitidas(0, 10)).toBe(1);
    expect(pagasPermitidas(5, 10)).toBe(5);
    expect(pagasPermitidas(10, 10)).toBe(9);
  });
});

describe('textoDasParcelas', () => {
  it('mostra quantas vezes de quanto e o total', () => {
    expect(textoDasParcelas(3, 100, 300)).toBe(`3x ${formatCurrency(100, true)} = ${formatCurrency(300, true)}`);
  });
});

describe('textoDasRemovidas', () => {
  const marco = idxDaData('2026-03-15');

  it('diz quantas saem e de que mês a que mês', () => {
    expect(textoDasRemovidas(marco, 2, 5)).toBe('3 (junho/2026 → agosto/2026)');
  });

  it('sem a data da compra mostra só a quantidade', () => {
    expect(textoDasRemovidas(null, 2, 5)).toBe('3');
  });

  it('sem nenhuma removida mostra zero', () => {
    expect(textoDasRemovidas(marco, 5, 5)).toBe('0');
  });
});

describe('custoReal', () => {
  it('desconta o estorno só quando ele foi marcado', () => {
    expect(custoReal(300, true, 50)).toBe(250);
    expect(custoReal(300, false, 50)).toBe(300);
  });
});

describe('textoDosMesesLivres', () => {
  it('conta os meses, no singular quando é um', () => {
    expect(textoDosMesesLivres(1)).toBe('Deixa de sair nos próximos 1 mês');
    expect(textoDosMesesLivres(4)).toBe('Deixa de sair nos próximos 4 meses');
  });
});

describe('parteMantida', () => {
  it('é a porcentagem das parcelas que ficam', () => {
    expect(parteMantida(1, 4)).toBe('25%');
    expect(parteMantida(4, 4)).toBe('100%');
  });
});
