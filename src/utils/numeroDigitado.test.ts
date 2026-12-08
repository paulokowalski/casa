import { describe, expect, it } from 'vitest';
import { inteiro, reais } from './numeroDigitado';

describe('inteiro', () => {
  it('vazio é null e texto que não é número é NaN', () => {
    expect(inteiro('  ')).toBeNull();
    expect(inteiro(' 12 ')).toBe(12);
    expect(inteiro('-3')).toBeNaN();
    expect(inteiro('1,5')).toBeNaN();
  });
});

describe('reais', () => {
  it('aceita o formato brasileiro com e sem milhar', () => {
    expect(reais('1.500,50')).toBe(1500.5);
    expect(reais('1500,5')).toBe(1500.5);
    expect(reais('R$ 12.345.678')).toBe(12345678);
    expect(reais('1.500')).toBe(1500);
  });

  it('ponto sem milhar é decimal', () => {
    expect(reais('19.9')).toBe(19.9);
    expect(reais('19.99')).toBe(19.99);
  });

  it('vazio é null e formato estranho é NaN', () => {
    expect(reais('')).toBeNull();
    expect(reais('1,234')).toBeNaN();
    expect(reais('1.50,00')).toBeNaN();
    expect(reais('abc')).toBeNaN();
  });
});
