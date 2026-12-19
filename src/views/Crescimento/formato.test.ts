import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cm,
  dataCurta,
  dataLonga,
  gramas,
  kg,
  mesDeVidaTexto,
  numero,
  numeroInvalido,
  numeroParaTexto,
  percentil,
  primeiroNome,
  quando,
} from './formato';

describe('datas', () => {
  it('formata a data curta e a longa', () => {
    expect(dataCurta('2025-05-01')).toBe('1 mai 2025');
    expect(dataCurta('2025-05-01T10:00:00')).toBe('1 mai 2025');
    expect(dataLonga('2026-03-09')).toBe('9 de março de 2026');
    expect(dataCurta(null)).toBe('');
    expect(dataLonga(undefined)).toBe('');
  });

  afterEach(() => vi.useRealTimers());

  it('a data curta esconde o ano só no ano corrente', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    expect(dataCurta('2026-12-25', false)).toBe('25 dez');
    expect(dataCurta('2025-12-25', false)).toBe('25 dez 2025');
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
    expect(dataCurta('2026-12-25', false)).toBe('25 dez 2026');
  });

  it('fala os dias em palavras', () => {
    expect([0, 1, -1, 5, -3].map(quando)).toEqual(['hoje', 'amanhã', 'ontem', 'em 5 dias', 'há 3 dias']);
  });
});

describe('medidas', () => {
  it('peso com 3 casas abaixo de 10 kg', () => {
    expect(kg(3.25)).toBe('3,250 kg');
    expect(kg(12.5)).toBe('12,50 kg');
    expect(kg(null)).toBe('–');
  });

  it('altura, percentil e ganho de peso', () => {
    expect(cm(52.25)).toBe('52,3 cm');
    expect(cm(undefined)).toBe('–');
    expect([0.5, 50.4, 99.5].map(percentil)).toEqual(['P<1', 'P50', 'P>99']);
    expect(percentil(null)).toBe('');
    expect(gramas(1250)).toBe('+1.250 g');
    expect(gramas(-30)).toBe('−30 g');
    expect(gramas(0)).toBe('0 g');
  });

  it('idade em meses e anos', () => {
    expect([0, 1, 7, 12, 13, 26].map(mesDeVidaTexto)).toEqual([
      'Primeiro mês',
      '1 mês',
      '7 meses',
      '1 ano',
      '1 ano e 1 mês',
      '2 anos e 2 meses',
    ]);
  });
});

describe('campos numéricos', () => {
  it('aceita vírgula ou ponto e recusa o que não é número', () => {
    expect(numero('3,25')).toBe(3.25);
    expect(numero(' 3.25 ')).toBe(3.25);
    expect(numero('')).toBeNull();
    expect(numero('3,2kg')).toBeNull();
    expect(numeroInvalido('3,2kg')).toBe(true);
    expect(numeroInvalido('1.234,5')).toBe(true);
    expect(numeroInvalido('  ')).toBe(false);
  });

  it('volta o número para o campo com vírgula', () => {
    expect(numeroParaTexto(3.25)).toBe('3,25');
    expect(numeroParaTexto(null)).toBe('');
  });

  it('pega o primeiro nome', () => {
    expect(primeiroNome('  Maria  da Silva ')).toBe('Maria');
  });
});
