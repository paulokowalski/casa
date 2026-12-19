import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dateToISO,
  diasAtras,
  formatCurrencyCurto,
  formatDateBR,
  maskCurrencyInput,
  parseCurrency,
  toCurrencyInput,
} from './format';

describe('valor digitado em reais', () => {
  it('a máscara trata os dígitos como centavos', () => {
    expect(maskCurrencyInput('1')).toBe('0,01');
    expect(maskCurrencyInput('123456')).toBe('1.234,56');
    expect(maskCurrencyInput('R$ 1.234,567')).toBe('12.345,67');
    expect(maskCurrencyInput('')).toBe('');
  });

  it('a máscara guarda o sinal de estorno', () => {
    expect(maskCurrencyInput('-')).toBe('-');
    expect(maskCurrencyInput('-5000')).toBe('-50,00');
  });

  it('lê o texto mascarado de volta como número', () => {
    expect(parseCurrency('1.234,56')).toBe(1234.56);
    expect(parseCurrency('-50,00')).toBe(-50);
    expect(parseCurrency('R$ 0,01')).toBe(0.01);
    expect(parseCurrency('')).toBe(0);
    expect(parseCurrency('abc')).toBe(0);
  });

  it('o valor salvo volta para o campo no mesmo formato da máscara', () => {
    expect(toCurrencyInput(1234.5)).toBe('1.234,50');
    expect(toCurrencyInput(-0.1)).toBe('-0,10');
    expect(toCurrencyInput(0)).toBe('0,00');
    for (const v of [0.01, 99.99, 1234.56, -321.1]) expect(parseCurrency(toCurrencyInput(v))).toBe(v);
  });
});

describe('moeda curta', () => {
  it('tira os centavos a partir de R$ 100', () => {
    expect(formatCurrencyCurto(12.5).replace(/\s/g, ' ')).toBe('R$ 12,50');
    expect(formatCurrencyCurto(1234.56).replace(/\s/g, ' ')).toBe('R$ 1.235');
  });
});

describe('datas', () => {
  it('a data ISO usa o dia local, sem passar por UTC', () => {
    expect(dateToISO(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(dateToISO(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  });

  it('mostra a data ISO no formato brasileiro', () => {
    expect(formatDateBR('2026-03-09')).toBe('09/03/2026');
    expect(formatDateBR('2026-03-09T23:00:00Z')).toBe('09/03/2026');
    expect(formatDateBR('')).toBe('');
  });

  describe('dias atrás a partir de hoje', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('zero é hoje e um número negativo vai para a frente', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 15, 12, 0));
      expect(diasAtras(0)).toBe('2026-06-15');
      expect(diasAtras(-3)).toBe('2026-06-18');
    });

    it('volta pela virada do ano', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2027, 0, 2, 0, 5));
      expect(diasAtras(6)).toBe('2026-12-27');
    });
  });
});
