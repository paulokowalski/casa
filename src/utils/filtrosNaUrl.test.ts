import { describe, expect, it } from 'vitest';
import { anoMesDaUrl, comParametros } from './filtrosNaUrl';
import { mesPadrao } from './mesPadrao';

describe('mesPadrao', () => {
  it('abre no mês seguinte, virando o ano em dezembro', () => {
    expect(mesPadrao(new Date(2026, 10, 30))).toEqual({ ano: 2026, mes: 12 });
    expect(mesPadrao(new Date(2026, 11, 31, 23, 59))).toEqual({ ano: 2027, mes: 1 });
  });

  it('no dia 31 não pula o mês curto', () => {
    expect(mesPadrao(new Date(2027, 0, 31))).toEqual({ ano: 2027, mes: 2 });
  });
});

describe('anoMesDaUrl', () => {
  it('lê ano e mês válidos', () => {
    expect(anoMesDaUrl(new URLSearchParams('ano=2027&mes=1'))).toEqual({ ano: 2027, mes: 1 });
    expect(anoMesDaUrl(new URLSearchParams('ano=2026&mes=12'))).toEqual({ ano: 2026, mes: 12 });
  });

  it('recusa mês fora de 1 a 12, ano estranho ou parâmetro faltando', () => {
    for (const q of ['ano=2026&mes=13', 'ano=2026&mes=0', 'ano=26&mes=1', 'ano=2026', 'mes=3', 'ano=2026&mes=1.5'])
      expect(anoMesDaUrl(new URLSearchParams(q))).toBeNull();
  });
});

describe('comParametros', () => {
  it('troca o ano e o mês na virada do ano e mantém o resto', () => {
    const novos = comParametros(new URLSearchParams('ano=2026&mes=12&aba=futuro'), { ano: 2027, mes: 1 });
    expect(novos?.toString()).toBe('ano=2027&mes=1&aba=futuro');
  });

  it('vazio ou null tira o parâmetro', () => {
    expect(comParametros(new URLSearchParams('ano=2026&busca=x'), { busca: '' })?.toString()).toBe('ano=2026');
    expect(comParametros(new URLSearchParams('ano=2026&busca=x'), { busca: null })?.toString()).toBe('ano=2026');
  });

  it('devolve null quando nada muda', () => {
    expect(comParametros(new URLSearchParams('ano=2026&mes=1'), { ano: 2026, mes: '1', extra: undefined })).toBeNull();
  });
});
