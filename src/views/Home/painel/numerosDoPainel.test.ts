import { describe, expect, it } from 'vitest';
import {
  barrasDoAno,
  dataPorExtenso,
  economiaNoAno,
  economiaNoMes,
  primeiroNome,
  variacaoNoAno,
} from './numerosDoPainel';
import type { SolarAno, SolarMes } from './tipos';

const DOZE_MESES = (valor: number) => Array.from({ length: 12 }, () => valor);

const solarAno = (campos: Partial<SolarAno> = {}): SolarAno => ({
  atual: DOZE_MESES(100),
  anterior: DOZE_MESES(80),
  ytdAtual: 300,
  ytdAnterior: 240,
  melhorMes: null,
  ...campos,
});

const solarMes = (acumulado: number): SolarMes => ({
  porDia: {},
  acumulado,
  mediaDiaria: null,
  previsao: null,
  diasNoMes: 31,
});

describe('economiaNoMes', () => {
  it('kWh acumulados do mês vezes a tarifa', () => {
    expect(economiaNoMes(solarMes(250), 0.9)).toBeCloseTo(225);
  });

  it('sem a geração do mês não há economia', () => {
    expect(economiaNoMes(null, 0.9)).toBeNull();
  });

  it('mês sem geração economiza zero', () => {
    expect(economiaNoMes(solarMes(0), 0.9)).toBe(0);
  });
});

describe('economiaNoAno', () => {
  it('soma dos meses do ano vezes a tarifa', () => {
    expect(economiaNoAno(solarAno(), 0.5)).toBeCloseTo(600);
  });

  it('sem a geração do ano não há economia', () => {
    expect(economiaNoAno(null, 0.5)).toBeNull();
  });
});

describe('variacaoNoAno', () => {
  it('quanto o ano até agora gerou a mais que o mesmo período do ano passado', () => {
    expect(variacaoNoAno(solarAno())).toBeCloseTo(0.25);
  });

  it('gerando menos a variação é negativa', () => {
    expect(variacaoNoAno(solarAno({ ytdAtual: 180 }))).toBeCloseTo(-0.25);
  });

  it('sem o ano passado para comparar não há variação', () => {
    expect(variacaoNoAno(solarAno({ ytdAnterior: 0 }))).toBeNull();
    expect(variacaoNoAno(null)).toBeNull();
  });
});

describe('barrasDoAno', () => {
  it('um mês por barra; os meses que ainda não chegaram ficam sem o ano atual', () => {
    const barras = barrasDoAno(solarAno({ atual: DOZE_MESES(100).map((v, i) => v + i) }), 3);
    expect(barras).toHaveLength(12);
    expect(barras[0]).toEqual({ mes: 'jan', atual: 100, anterior: 80 });
    expect(barras[2]).toEqual({ mes: 'mar', atual: 102, anterior: 80 });
    expect(barras[3]).toEqual({ mes: 'abr', atual: null, anterior: 80 });
  });

  it('em dezembro todos os meses têm o ano atual', () => {
    expect(barrasDoAno(solarAno(), 12).every((b) => b.atual !== null)).toBe(true);
  });

  it('sem a geração do ano não há barras', () => {
    expect(barrasDoAno(null, 5)).toEqual([]);
  });
});

describe('primeiroNome', () => {
  it('só o primeiro nome, sem espaços nas pontas', () => {
    expect(primeiroNome('  Fulano   de Tal Teste ')).toBe('Fulano');
  });

  it('sem usuário não há nome', () => {
    expect(primeiroNome(undefined)).toBeUndefined();
  });
});

describe('dataPorExtenso', () => {
  it('dia da semana, dia e mês por extenso', () => {
    expect(dataPorExtenso({ ano: 2026, mes: 12, dia: 19 })).toBe('sábado, 19 de dezembro');
  });

  it('virada do ano', () => {
    expect(dataPorExtenso({ ano: 2027, mes: 1, dia: 1 })).toBe('sexta-feira, 1 de janeiro');
  });
});
