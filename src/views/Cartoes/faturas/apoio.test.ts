import { describe, expect, it } from 'vitest';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { chaveAtual, chave, mesAoEscolherAno, mesDaAbertura, mesInicial, vencimento } from './apoio';

const fatura = (ano: number, mes: number): FaturaDoCartao => ({
  ano,
  mes,
  total: 100,
  paga: false,
  dataPagamento: null,
  parcelas: [],
});

describe('vencimento', () => {
  it('usa o dia do cartão, limitado ao último dia do mês', () => {
    expect(vencimento(2026, 12, 10)).toBe('10/12/2026');
    expect(vencimento(2027, 2, 31)).toBe('28/02/2027');
    expect(vencimento(2028, 2, 30)).toBe('29/02/2028');
    expect(vencimento(2026, 4, null)).toBeNull();
  });
});

describe('mês atual', () => {
  it('a chave do mês é calculada na hora', () => {
    expect(chaveAtual(new Date(2026, 11, 31, 23, 59))).toBe(chave(2026, 12));
    expect(chaveAtual(new Date(2027, 0, 1))).toBe(chave(2027, 1));
  });

  it('abre na fatura do mês de hoje', () => {
    const faturas = [fatura(2027, 2), fatura(2027, 1), fatura(2026, 12), fatura(2026, 11)];
    expect(mesInicial(faturas, new Date(2026, 11, 7))).toEqual({ ano: 2026, mes: 12 });
    expect(mesInicial(faturas, new Date(2027, 0, 1))).toEqual({ ano: 2027, mes: 1 });
  });

  it('sem fatura no mês de hoje, abre na próxima; sem próxima, na mais recente', () => {
    expect(mesInicial([fatura(2027, 3), fatura(2027, 2), fatura(2026, 10)], new Date(2026, 11, 7))).toEqual({
      ano: 2027,
      mes: 2,
    });
    expect(mesInicial([fatura(2026, 10), fatura(2026, 9)], new Date(2026, 11, 7))).toEqual({ ano: 2026, mes: 10 });
  });

  it('abre na fatura mostrada no cartão, mesmo que não seja a do mês de hoje', () => {
    const faturas = [fatura(2027, 1), fatura(2026, 12), fatura(2026, 10)];
    const hoje = new Date(2026, 11, 7);
    expect(mesDaAbertura(faturas, { ano: 2026, mes: 10 }, hoje)).toEqual({ ano: 2026, mes: 10 });
    expect(mesDaAbertura(faturas, null, hoje)).toEqual({ ano: 2026, mes: 12 });
    expect(mesDaAbertura(faturas, { ano: 2026, mes: 11 }, hoje)).toEqual({ ano: 2026, mes: 12 });
  });

  it('ao escolher o ano, fica no mês de hoje só se for o ano atual e tiver fatura', () => {
    const faturas = [fatura(2027, 1), fatura(2026, 12), fatura(2026, 3), fatura(2025, 8), fatura(2025, 12)];
    const hoje = new Date(2026, 11, 7);
    expect(mesAoEscolherAno(faturas, 2026, hoje)).toBe(12);
    expect(mesAoEscolherAno(faturas, 2025, hoje)).toBe(8);
    expect(mesAoEscolherAno(faturas, 2026, new Date(2026, 4, 1))).toBe(3);
  });
});
