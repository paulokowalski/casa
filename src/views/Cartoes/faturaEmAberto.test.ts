import { describe, expect, it } from 'vitest';
import type { FaturaEmAberto } from '../../types/cartoes';
import { situacaoDaFatura, tituloDaFatura } from './faturaEmAberto';

const HOJE = '2026-12-22';

const fatura = (campos: Partial<FaturaEmAberto> = {}): FaturaEmAberto => ({
  cartaoId: 'c1',
  ano: 2027,
  mes: 1,
  total: 1530.4,
  vencimento: '2027-01-05',
  ...campos,
});

describe('tituloDaFatura', () => {
  it('perto de hoje mostra só o mês, mesmo na virada do ano', () => {
    expect(tituloDaFatura(fatura(), HOJE)).toBe('Fatura de janeiro');
    expect(tituloDaFatura(fatura({ ano: 2026, mes: 12 }), HOJE)).toBe('Fatura de dezembro');
    expect(tituloDaFatura(fatura({ ano: 2027, mes: 11 }), HOJE)).toBe('Fatura de novembro');
    expect(tituloDaFatura(fatura({ ano: 2026, mes: 1 }), HOJE)).toBe('Fatura de janeiro');
  });

  it('a 12 meses ou mais de hoje mostra o ano', () => {
    expect(tituloDaFatura(fatura({ ano: 2027, mes: 12 }), HOJE)).toBe('Fatura de dezembro de 2027');
    expect(tituloDaFatura(fatura({ ano: 2025, mes: 12 }), HOJE)).toBe('Fatura de dezembro de 2025');
    expect(tituloDaFatura(fatura({ ano: 2031, mes: 2 }), HOJE)).toBe('Fatura de fevereiro de 2031');
  });
});

describe('situacaoDaFatura', () => {
  it('a vencer mostra o dia', () => {
    expect(situacaoDaFatura(fatura(), HOJE)).toEqual({ texto: 'Vence 05/01', tom: 'info' });
    expect(situacaoDaFatura(fatura({ vencimento: '2026-12-23' }), HOJE)).toEqual({ texto: 'Vence 23/12', tom: 'info' });
  });

  it('no dia do vencimento ainda não está atrasada', () => {
    expect(situacaoDaFatura(fatura({ vencimento: HOJE }), HOJE)).toEqual({ texto: 'Vence hoje', tom: 'warning' });
  });

  it('depois do vencimento está atrasada', () => {
    expect(situacaoDaFatura(fatura({ vencimento: '2026-12-21' }), HOJE)).toEqual({
      texto: 'Atrasada: 21/12',
      tom: 'error',
    });
  });

  it('cartão sem vencimento só fica atrasado depois que o mês da fatura acaba', () => {
    const semVencimento = (ano: number, mes: number) => fatura({ ano, mes, vencimento: null });
    expect(situacaoDaFatura(semVencimento(2027, 1), HOJE)).toEqual({ texto: 'Sem vencimento', tom: 'neutral' });
    expect(situacaoDaFatura(semVencimento(2026, 12), '2026-12-31')).toEqual({
      texto: 'Sem vencimento',
      tom: 'neutral',
    });
    expect(situacaoDaFatura(semVencimento(2026, 12), '2027-01-01')).toEqual({ texto: 'Atrasada', tom: 'error' });
  });
});
