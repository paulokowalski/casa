import { describe, expect, it } from 'vitest';
import {
  comNpu,
  eixoDeGraus,
  eixoDeMs,
  eixoDePct,
  picosDeTemperatura,
  temperaturasDosDiscos,
  textoDaCpuLimitada,
  textoDeHoras,
  textoDeMinutos,
} from './seriesDoDia';

describe('temperaturasDosDiscos', () => {
  it('junta os discos numa linha por horário, em ordem', () => {
    const discos = [
      {
        nome: 'sda',
        pontos: [
          { horario: '10:05', temperatura: 41 },
          { horario: '10:00', temperatura: 40 },
        ],
      },
      { nome: 'nvme', pontos: [{ horario: '10:00', temperatura: 55 }] },
    ];
    expect(temperaturasDosDiscos(discos)).toEqual([
      { horario: '10:00', d0: 40, d1: 55 },
      { horario: '10:05', d0: 41 },
    ]);
  });

  it('sem discos não tem linhas', () => {
    expect(temperaturasDosDiscos([])).toEqual([]);
  });
});

describe('comNpu', () => {
  it('põe a NPU do host no mesmo horário e nulo onde o host não tem leitura', () => {
    const serie = [
      { horario: '10:00', cpu: 10 },
      { horario: '10:05', cpu: 20 },
    ];
    expect(comNpu(serie, [{ horario: '10:00', npu: 3 }])).toEqual([
      { horario: '10:00', cpu: 10, npu: 3 },
      { horario: '10:05', cpu: 20, npu: null },
    ]);
  });
});

describe('picosDeTemperatura', () => {
  it('ordena os dias, tira os sem leitura e mostra dia/mês', () => {
    const dias = [
      { data: '2026-12-02', resumo: { discoTemperaturaMax: 45, hdTemperaturaMax: 40 } },
      { data: '2026-11-30', resumo: { discoTemperaturaMax: 42, hdTemperaturaMax: null } },
      { data: '2026-12-01', resumo: { discoTemperaturaMax: null, hdTemperaturaMax: null } },
    ];
    expect(picosDeTemperatura(dias)).toEqual([
      { horario: '30/11', pico: 42, hds: null },
      { horario: '02/12', pico: 45, hds: 40 },
    ]);
  });

  it('não muda a lista recebida', () => {
    const dias = [
      { data: '2026-12-02', resumo: { discoTemperaturaMax: 45, hdTemperaturaMax: 40 } },
      { data: '2026-11-30', resumo: { discoTemperaturaMax: 42, hdTemperaturaMax: null } },
    ];
    picosDeTemperatura(dias);
    expect(dias[0].data).toBe('2026-12-02');
  });
});

describe('textos do resumo', () => {
  it('minutos: zero vira "nenhum minuto"', () => {
    expect(textoDeMinutos(0)).toBe('nenhum minuto');
    expect(textoDeMinutos(12)).toBe('12 min');
  });

  it('horas: sem leitura vira travessão', () => {
    expect(textoDeHoras(null)).toBe('—');
    expect(textoDeHoras(1234.5)).toBe('1.234,5 h');
  });

  it('CPU limitada: sem leitura, nunca ou os minutos com o limite', () => {
    expect(textoDaCpuLimitada(null, null)).toBe('—');
    expect(textoDaCpuLimitada(0, 100)).toBe('nunca');
    expect(textoDaCpuLimitada(15, 80)).toBe('15 min (até 80%)');
  });

  it('eixos com a unidade colada', () => {
    expect(eixoDePct(50)).toBe('50%');
    expect(eixoDeMs(30)).toBe('30ms');
    expect(eixoDeGraus(40)).toBe('40°');
  });
});
