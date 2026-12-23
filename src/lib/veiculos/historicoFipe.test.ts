import { describe, expect, it } from 'vitest';
import { fipeAtrasada, mesesDeHistorico, textoDosMeses, ultimos12Meses, variacaoFipe } from './historicoFipe';

const ponto = (mesReferencia: string, valor: number) => ({ mesReferencia, valor });

describe('ultimos12Meses', () => {
  it('ordena por mês e tira valor zerado e mês em outro formato', () => {
    const pontos = ultimos12Meses([
      ponto('03/2026', 48000),
      ponto('dezembro de 2025', 52000),
      ponto('02/2026', 0),
      ponto('12/2025', 51000),
      ponto('13/2025', 51000),
    ]);
    expect(pontos).toEqual([ponto('12/2025', 51000), ponto('03/2026', 48000)]);
  });

  it('com meses faltando corta pelo mês, não pela quantidade de pontos', () => {
    const pontos = ultimos12Meses([
      ponto('11/2025', 60000),
      ponto('12/2025', 58000),
      ponto('06/2026', 55000),
      ponto('12/2026', 52000),
    ]);
    expect(pontos.map((p) => p.mesReferencia)).toEqual(['12/2025', '06/2026', '12/2026']);
  });

  it('sem histórico fica vazio', () => {
    expect(ultimos12Meses([])).toEqual([]);
  });
});

describe('variacaoFipe', () => {
  it('sem dois meses com valor não tem variação', () => {
    expect(variacaoFipe([])).toBeNull();
    expect(variacaoFipe([ponto('01/2026', 50000)])).toBeNull();
    expect(variacaoFipe([ponto('01/2026', 0), ponto('02/2026', 50000)])).toBeNull();
  });

  it('com pouco histórico diz quantos meses comparou', () => {
    expect(variacaoFipe([ponto('09/2026', 50000), ponto('12/2026', 47000)])).toEqual({
      meses: 3,
      percentual: -6,
      diferenca: -3000,
      mediaMensal: -1000,
    });
  });

  it('com histórico longo compara com 12 meses atrás', () => {
    const variacao = variacaoFipe([ponto('01/2025', 90000), ponto('12/2025', 50000), ponto('12/2026', 56000)]);
    expect(variacao).toEqual({ meses: 12, percentual: 12, diferenca: 6000, mediaMensal: 500 });
  });
});

describe('fipeAtrasada', () => {
  it('avisa a partir de dois meses de atraso', () => {
    expect(fipeAtrasada('12/2026', '2026-12-23')).toBe(false);
    expect(fipeAtrasada('11/2026', '2026-12-31')).toBe(false);
    expect(fipeAtrasada('10/2026', '2026-12-01')).toBe(true);
  });

  it('conta certo na virada do ano', () => {
    expect(fipeAtrasada('12/2026', '2027-01-31')).toBe(false);
    expect(fipeAtrasada('11/2026', '2027-01-01')).toBe(true);
  });

  it('sem consulta ou com mês em outro formato não acusa atraso', () => {
    expect(fipeAtrasada(null, '2026-12-23')).toBe(false);
    expect(fipeAtrasada('outubro de 2026', '2026-12-23')).toBe(false);
  });
});

describe('mesesDeHistorico', () => {
  it('conta do primeiro ao último mês, mesmo fora de ordem', () => {
    expect(mesesDeHistorico([ponto('12/2026', 1), ponto('10/2025', 2), ponto('01/2026', 3)])).toBe(14);
    expect(mesesDeHistorico([ponto('12/2026', 1)])).toBe(0);
    expect(mesesDeHistorico([])).toBe(0);
  });
});

describe('textoDosMeses', () => {
  it('usa o singular para um mês', () => {
    expect(textoDosMeses(1)).toBe('1 mês');
    expect(textoDosMeses(12)).toBe('12 meses');
  });
});
