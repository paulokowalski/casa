import { describe, expect, it } from 'vitest';
import { curvaDoCeu, ehNoite, horaDoEixo, janelaDoCeu, solNaCurva } from './ceu';

const ponto = (horario: string, potencia: number) => ({ horario, potencia });

describe('ehNoite', () => {
  it('é dia das 5h30 até antes das 19h', () => {
    expect(ehNoite(5 * 60 + 30)).toBe(false);
    expect(ehNoite(12 * 60)).toBe(false);
    expect(ehNoite(18 * 60 + 59)).toBe(false);
  });

  it('é noite a partir das 19h e antes das 5h30', () => {
    expect(ehNoite(19 * 60)).toBe(true);
    expect(ehNoite(0)).toBe(true);
    expect(ehNoite(5 * 60 + 29)).toBe(true);
  });
});

describe('curvaDoCeu', () => {
  it('troca o horário por minutos do dia e mantém horário e potência', () => {
    expect(curvaDoCeu([ponto('06:05', 100), ponto('14:30', 2100)])).toEqual([
      { horario: '06:05', potencia: 100, minutos: 365 },
      { horario: '14:30', potencia: 2100, minutos: 870 },
    ]);
  });

  it('sem leituras fica vazia', () => {
    expect(curvaDoCeu([])).toEqual([]);
  });
});

describe('janelaDoCeu', () => {
  it('vai das 5h às 19h quando as leituras cabem nela', () => {
    expect(janelaDoCeu(curvaDoCeu([ponto('06:00', 1), ponto('14:00', 1)]))).toEqual([300, 1140]);
  });

  it('cresce para não esconder leituras de fora', () => {
    expect(janelaDoCeu(curvaDoCeu([ponto('00:10', 0), ponto('23:50', 0)]))).toEqual([10, 1430]);
  });

  it('sem leituras usa a janela padrão', () => {
    expect(janelaDoCeu([])).toEqual([300, 1140]);
  });
});

describe('solNaCurva', () => {
  const curva = curvaDoCeu([ponto('10:00', 900), ponto('14:00', 700)]);

  it('de dia o sol fica na última leitura', () => {
    expect(solNaCurva(curva, 14 * 60 + 5)).toEqual({ horario: '14:00', potencia: 700, minutos: 840 });
  });

  it('de noite não há sol', () => {
    expect(solNaCurva(curva, 20 * 60)).toBeNull();
  });

  it('sem leituras não há sol', () => {
    expect(solNaCurva([], 12 * 60)).toBeNull();
  });
});

describe('horaDoEixo', () => {
  it('mostra a hora cheia', () => {
    expect(horaDoEixo(360)).toBe('6h');
    expect(horaDoEixo(1080)).toBe('18h');
  });
});
