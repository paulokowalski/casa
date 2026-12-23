import { describe, expect, it } from 'vitest';
import { cabeNaPotencia, potenciaPorHora, potenciaPorMinuto, temPotencia } from './potencia';
import type { ArDia } from '../../types/arCondicionado';

const ponto = (horario: string, potencia: number | null) => ({
  horario,
  potencia,
  ligado: 1,
  ajustado: null,
  ambiente: null,
});

const dia = (data: string, pontosDe: Record<string, ReturnType<typeof ponto>[]>): ArDia => ({
  data,
  aparelhos: Object.entries(pontosDe).map(([aparelho, pontos]) => ({
    resumo: {
      data,
      aparelho,
      nome: aparelho,
      minutosLigado: 1,
      minutosNoMaximo: 0,
      minutosComDados: 1,
      menorAjustado: null,
      maiorAmbiente: null,
      kwh: null,
      minutosSemPotencia: 0,
    },
    noMaximo: [],
    pontos,
  })),
});

const doisAres = dia('2026-12-16', {
  sala: [ponto('10:00', 800), ponto('10:02', 0)],
  quarto: [ponto('09:59', 500), ponto('10:00', 600), ponto('10:02', null)],
});

describe('potenciaPorMinuto', () => {
  it('junta os ares no mesmo minuto, em ordem, e deixa sem valor o minuto sem medição', () => {
    expect(potenciaPorMinuto(doisAres, 'todos')).toEqual([
      { quando: '09:59', quarto: 500 },
      { quando: '10:00', sala: 800, quarto: 600 },
      { quando: '10:02', sala: 0 },
    ]);
  });

  it('com um ar escolhido deixa só ele, sem perder os minutos dele', () => {
    expect(potenciaPorMinuto(doisAres, 'quarto')).toEqual([
      { quando: '09:59', quarto: 500 },
      { quando: '10:00', quarto: 600 },
      { quando: '10:02' },
    ]);
  });

  it('dia sem leitura não tem linha', () => {
    expect(potenciaPorMinuto(dia('2026-12-16', {}), 'todos')).toEqual([]);
  });
});

describe('potenciaPorHora', () => {
  it('faz a média de cada hora por ar e mantém as 24 horas de cada dia, em ordem', () => {
    const vespera = dia('2026-12-15', { sala: [ponto('23:00', 1000), ponto('23:30', 501), ponto('23:40', null)] });
    const linhas = potenciaPorHora([vespera, doisAres], 'todos');
    expect(linhas).toHaveLength(48);
    expect(linhas[0]).toEqual({ quando: '15/12 0h' });
    expect(linhas[23]).toEqual({ quando: '15/12 23h', sala: 751 });
    expect(linhas[33]).toEqual({ quando: '16/12 9h', quarto: 500 });
    expect(linhas[34]).toEqual({ quando: '16/12 10h', sala: 400, quarto: 600 });
  });

  it('com um ar escolhido deixa só ele', () => {
    expect(potenciaPorHora([doisAres], 'sala')[10]).toEqual({ quando: '16/12 10h', sala: 400 });
  });

  it('sem dias não tem linhas', () => {
    expect(potenciaPorHora([], 'todos')).toEqual([]);
  });
});

describe('temPotencia', () => {
  it('zero medido conta como medição', () => {
    expect(temPotencia([{ quando: '10:00', sala: 0 }])).toBe(true);
  });

  it('só linhas vazias, ou nenhuma, é sem medição', () => {
    expect(temPotencia([{ quando: '10:00' }])).toBe(false);
    expect(temPotencia([])).toBe(false);
  });
});

describe('cabeNaPotencia', () => {
  it('vai até 10 dias', () => {
    expect(cabeNaPotencia({ de: '2026-12-07', ate: '2026-12-16' })).toBe(true);
    expect(cabeNaPotencia({ de: '2026-12-06', ate: '2026-12-16' })).toBe(false);
  });
});
