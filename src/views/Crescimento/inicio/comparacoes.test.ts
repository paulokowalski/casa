import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GanhoPeso, UltimaMedida } from '../../../types/crescimento';
import {
  detalheDaMedida,
  esperadoDoGanho,
  fraseDaAltura,
  fraseDaCabeca,
  fraseDoGanho,
  fraseDoPeso,
} from './comparacoes';

function medida(valor: number, campos: Partial<UltimaMedida> = {}): UltimaMedida {
  return { data: '2026-03-10', valor, z: null, percentil: null, faixa: null, ...campos };
}

describe('fraseDoPeso', () => {
  it('compara com o objeto do mesmo peso, pelo último mínimo alcançado', () => {
    expect(fraseDoPeso(medida(2))).toBe('do peso de um melão');
    expect(fraseDoPeso(medida(2.8))).toBe('do peso de um gatinho');
    expect(fraseDoPeso(medida(25))).toBe('do peso de um galão de água de 20 litros');
  });

  it('sem pesagem avisa', () => {
    expect(fraseDoPeso(undefined)).toBe('ainda sem pesagem');
  });
});

describe('fraseDaAltura', () => {
  it('compara com o objeto do mesmo tamanho', () => {
    expect(fraseDaAltura(medida(50))).toBe('do tamanho de um ursinho de pelúcia');
    expect(fraseDaAltura(medida(72))).toBe('do tamanho de um violão');
  });

  it('sem medida avisa', () => {
    expect(fraseDaAltura(undefined)).toBe('ainda sem medida');
  });
});

describe('fraseDaCabeca', () => {
  it('diz quanto cresceu desde o nascimento', () => {
    expect(fraseDaCabeca(medida(38.5), 34)).toBe('cresceu 4,5 cm desde que nasceu');
  });

  it('sem o perímetro ao nascer ou sem crescimento só diz o que é', () => {
    expect(fraseDaCabeca(medida(38), null)).toBe('perímetro da cabeça');
    expect(fraseDaCabeca(medida(34), 34)).toBe('perímetro da cabeça');
  });

  it('sem medida avisa', () => {
    expect(fraseDaCabeca(undefined, 34)).toBe('ainda sem medida');
  });
});

describe('detalheDaMedida', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  it('medida deste ano mostra a data sem o ano', () => {
    expect(detalheDaMedida(medida(5, { percentil: 50, data: '2026-03-10' }))).toBe('P50 · 10 mar');
  });

  it('junta o percentil e a data', () => {
    expect(detalheDaMedida(medida(5, { percentil: 42.4, data: '2025-03-10' }))).toBe('P42 · 10 mar 2025');
  });

  it('sem percentil mostra só a data', () => {
    expect(detalheDaMedida(medida(5, { data: '2025-03-10' }))).toBe('10 mar 2025');
  });
});

describe('esperadoDoGanho', () => {
  const ganho = (campos: Partial<GanhoPeso>): GanhoPeso => ({
    gramas: 600,
    dias: 20,
    gramasPorDia: 30,
    esperadoMinimo: null,
    esperadoMaximo: null,
    situacao: null,
    ...campos,
  });

  it('mostra a faixa esperada para a idade', () => {
    expect(esperadoDoGanho(ganho({ esperadoMinimo: 20, esperadoMaximo: 35 }))).toBe(
      '; o esperado nesta idade é 20–35 g/dia',
    );
  });

  it('sem faixa não mostra nada', () => {
    expect(esperadoDoGanho(ganho({}))).toBe('');
  });
});

describe('fraseDoGanho', () => {
  const ganho = (campos: Partial<GanhoPeso>): GanhoPeso => ({
    gramas: 600,
    dias: 20,
    gramasPorDia: 30,
    esperadoMinimo: null,
    esperadoMaximo: null,
    situacao: null,
    ...campos,
  });

  it('peso que subiu diz quanto ganhou e por dia, com o esperado', () => {
    expect(fraseDoGanho(ganho({ esperadoMinimo: 20, esperadoMaximo: 35 }))).toEqual({
      verbo: 'Ganhou',
      quanto: '600 g',
      resto: ' em 20 dias (30 g/dia; o esperado nesta idade é 20–35 g/dia).',
    });
  });

  it('peso que caiu diz quanto perdeu, sem sinal de menos no total', () => {
    expect(fraseDoGanho(ganho({ gramas: -200, dias: 30, gramasPorDia: -6.7 }))).toEqual({
      verbo: 'Perdeu',
      quanto: '200 g',
      resto: ' em 30 dias (−7 g/dia).',
    });
  });

  it('peso igual diz que manteve', () => {
    expect(fraseDoGanho(ganho({ gramas: 0, dias: 15, gramasPorDia: 0 }))).toEqual({
      verbo: 'Manteve o peso',
      quanto: '',
      resto: ' em 15 dias.',
    });
  });

  it('ganho com milhar usa o ponto brasileiro', () => {
    expect(fraseDoGanho(ganho({ gramas: 1250, dias: 40, gramasPorDia: 31.2 })).quanto).toBe('1.250 g');
  });
});
