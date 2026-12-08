import { describe, expect, it } from 'vitest';
import { montarSolarAno, montarSolarHoje, montarSolarMes } from './solar';
import { geracaoPorMes } from '../../../lib/energia';
import type { Hoje } from './tipos';

const HOJE: Hoje = { ano: 2026, mes: 3, dia: 10, hora: 14, iso: '2026-03-10' };

describe('montarSolarHoje', () => {
  it('monta a curva com hora de texto ou de lista e acha o pico e a última leitura', () => {
    const s = montarSolarHoje({
      geracao: 12.5,
      valores: [
        { data: '2026-03-10T08:00:00', valor: 500 },
        { data: [2026, 3, 10, 12, 5], valor: 3200 },
        { data: '2026-03-10T14:30:00', valor: 2100 },
        { data: undefined, valor: 999 },
      ],
    });
    expect(s.kwh).toBe(12.5);
    expect(s.curva.map((c) => c.horario)).toEqual(['08:00', '12:05', '14:30']);
    expect(s.pico).toEqual({ horario: '12:05', potencia: 3200 });
    expect(s.agora).toEqual({ horario: '14:30', potencia: 2100 });
  });

  it('aceita os nomes antigos dos campos', () => {
    const s = montarSolarHoje({ gerado: 3, potencias: [{ data: '2026-03-10T09:00', potencia: 800 }] });
    expect(s.kwh).toBe(3);
    expect(s.pico?.potencia).toBe(800);
  });

  it('sem dados não tem geração nem pico', () => {
    expect(montarSolarHoje(null)).toEqual({ kwh: null, curva: [], pico: null, agora: null });
    expect(montarSolarHoje({ valores: [{ data: '2026-03-10T06:00', valor: 0 }] }).pico).toBeNull();
  });
});

describe('montarSolarMes', () => {
  const leituras = [
    { data: '2026-03-01T12:00', valor: 20 },
    { data: '2026-03-01T13:00', valor: 10 },
    { data: [2026, 3, 2, 12, 0], valor: 20 },
    { data: '2026-03-03T12:00', valor: 10 },
    { data: '2026-03-10T12:00', valor: 5 },
  ];

  it('soma por dia e faz a média só dos dias completos', () => {
    const m = montarSolarMes(leituras, HOJE);
    expect(m.porDia).toEqual({ 1: 30, 2: 20, 3: 10, 10: 5 });
    expect(m.acumulado).toBe(65);
    expect(m.mediaDiaria).toBe(20);
    expect(m.diasNoMes).toBe(31);
  });

  it('prevê o mês com a média nos dias que faltam e em hoje, se ainda gerou menos que ela', () => {
    expect(montarSolarMes(leituras, HOJE).previsao).toBe(60 + 20 + 21 * 20);
  });

  it('sem dias completos não há média nem previsão', () => {
    const m = montarSolarMes([{ data: '2026-03-10T12:00', valor: 5 }], HOJE);
    expect(m.mediaDiaria).toBeNull();
    expect(m.previsao).toBeNull();
    expect(montarSolarMes(undefined, HOJE).acumulado).toBe(0);
  });
});

describe('montarSolarAno', () => {
  it('lê o mês pelo nome em inglês ou pelo número', () => {
    expect(
      geracaoPorMes([
        { month: 'january', value: 100 },
        { month: 3, geracao: 300 },
        { month: 'x', value: 9 },
      ]),
    ).toEqual([100, 0, 300, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('compara só os meses fechados e acha o melhor mês', () => {
    const a = montarSolarAno(
      [
        { month: 1, value: 400 },
        { month: 2, value: 500 },
        { month: 3, value: 900 },
      ],
      [
        { month: 1, value: 300 },
        { month: 2, value: 300 },
        { month: 3, value: 300 },
      ],
      HOJE,
    );
    expect(a.ytdAtual).toBe(900);
    expect(a.ytdAnterior).toBe(600);
    expect(a.melhorMes).toEqual({ idx: 2, valor: 900 });
  });
});
