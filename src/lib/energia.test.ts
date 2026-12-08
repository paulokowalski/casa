import { describe, expect, it } from 'vitest';
import { curvaDoDia, geracaoDoMesPorDia, geracaoPorMes, resumoDoDia, resumoDoMes, somaPorDia } from './energia';

describe('geracaoPorMes', () => {
  it('aceita o mês em inglês ou número e value ou geracao', () => {
    const meses = geracaoPorMes([
      { month: 'JANUARY', value: 100 },
      { month: 'december', geracao: 50 },
      { month: 3, value: 7 },
      { month: 'XYZ', value: 9 },
      { month: 13, value: 9 },
    ]);
    expect(meses[0]).toBe(100);
    expect(meses[2]).toBe(7);
    expect(meses[11]).toBe(50);
    expect(meses.reduce((a, b) => a + b, 0)).toBe(157);
  });

  it('resposta que não é lista vira 12 zeros', () => {
    expect(geracaoPorMes(null)).toEqual(Array(12).fill(0));
  });
});

describe('geração por dia', () => {
  it('soma as leituras do mesmo dia, com a data em texto ou lista', () => {
    expect(
      somaPorDia([
        { data: '2026-12-01T10:00', valor: 1.5 },
        { data: [2026, 12, 1, 11, 0], potencia: 2 },
        { data: '2026-12-02', valor: 3 },
        { data: 'lixo', valor: 9 },
      ]),
    ).toEqual({ 1: 3.5, 2: 3 });
  });

  it('preenche todos os dias do mês, inclusive fevereiro bissexto', () => {
    const dias = geracaoDoMesPorDia([{ data: '2028-02-29', valor: 4 }], 2028, 2);
    expect(dias).toHaveLength(29);
    expect(dias[28]).toEqual({ dia: 29, geracao: 4 });
    expect(dias[0].geracao).toBe(0);
  });
});

describe('curva do dia', () => {
  it('monta a curva e o total, ignorando leitura sem hora', () => {
    const { curva, kwh } = curvaDoDia({
      gerado: 12.3,
      potencias: [
        { data: [2026, 12, 7, 6, 5], potencia: 0 },
        { data: '2026-12-07T12:00:00', potencia: 3000 },
        { data: '2026-12-07', potencia: 1 },
      ],
    });
    expect(curva).toEqual([
      { horario: '06:05', potencia: 0 },
      { horario: '12:00', potencia: 3000 },
    ]);
    expect(kwh).toBe(12.3);
    expect(curvaDoDia(undefined)).toEqual({ curva: [], kwh: null });
  });

  it('resume pico, média e quanto tempo gerou', () => {
    const r = resumoDoDia([
      { horario: '06:00', potencia: 0 },
      { horario: '07:30', potencia: 500 },
      { horario: '12:00', potencia: 3000 },
      { horario: '17:45', potencia: 100 },
      { horario: '19:00', potencia: 0 },
    ]);
    expect(r).toMatchObject({
      pico: { horario: '12:00', potencia: 3000 },
      inicio: '07:30',
      fim: '17:45',
      duracaoMin: 615,
    });
    expect(r?.media).toBe(720);
    expect(resumoDoDia([])).toBeNull();
  });
});

describe('resumoDoMes', () => {
  it('média só dos dias com geração e o melhor dia', () => {
    const r = resumoDoMes(
      [
        { dia: 1, geracao: 10 },
        { dia: 2, geracao: 0 },
        { dia: 3, geracao: 20 },
      ],
      [{ geracao: 300 }, { geracao: 30 }],
    );
    expect(r).toEqual({ totalMes: 30, media: 15, melhor: { dia: 3, geracao: 20 }, totalAno: 330, dias: 2 });
    expect(resumoDoMes([], []).media).toBeNull();
  });
});
