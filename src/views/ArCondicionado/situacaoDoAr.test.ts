import { describe, expect, it } from 'vitest';
import type { ArAparelho } from '../../types/arCondicionado';
import { textoDaSituacao, textoDeHoje } from './situacaoDoAr';

const ar = (extra: Partial<ArAparelho> = {}): ArAparelho => ({
  aparelho: 'climate.q',
  nome: 'Quarto',
  modo: 'cool',
  ligado: true,
  ajustado: 23,
  ambiente: 25,
  filtro: null,
  esforco: 'MEDIO',
  recebidoEm: '2026-12-22T15:20:40',
  desatualizado: false,
  desde: '2026-12-22T10:00:00',
  desdeAntes: false,
  minutosLigadoHoje: 490,
  minutosNoMaximo: 0,
  minutosSemConexao: 0,
  potencia: 800,
  kwhHoje: 8.1,
  potenciaNominal: null,
  referencia: null,
  desligaEm: null,
  naoDesligouEm: null,
  limiteLigadoHoras: null,
  ...extra,
});

describe('textoDaSituacao', () => {
  it('diz há quanto tempo está ligado, até a última leitura', () => {
    expect(textoDaSituacao(ar())).toBe('Ligado há 5h 20min');
  });

  it('diz há quanto tempo está desligado', () => {
    expect(textoDaSituacao(ar({ ligado: false, modo: 'off' }))).toBe('Desligado há 5h 20min');
  });

  it('atravessa a meia-noite e a virada do ano', () => {
    expect(textoDaSituacao(ar({ desde: '2026-12-31T23:00:00', recebidoEm: '2027-01-01T01:30:05' }))).toBe(
      'Ligado há 2h 30min',
    );
  });

  it('estado que já vinha de antes das leituras vira "há mais de"', () => {
    expect(textoDaSituacao(ar({ desde: '2026-12-21T00:00:00', desdeAntes: true }))).toBe('Ligado há mais de 39h 20min');
  });

  it('no primeiro minuto não mostra 0min', () => {
    expect(textoDaSituacao(ar({ desde: '2026-12-22T15:20:00' }))).toBe('Ligado há menos de 1min');
    expect(textoDaSituacao(ar({ desde: '2026-12-22T15:20:00', desdeAntes: true }))).toBe('Ligado há menos de 1min');
  });

  it('sem conexão mostra o tempo da queda, não o de desligado', () => {
    expect(textoDaSituacao(ar({ ligado: false, modo: 'unavailable', minutosSemConexao: 20 }))).toBe(
      'Sem conexão há 20min',
    );
  });
});

describe('textoDeHoje', () => {
  it('junta tempo ligado, energia e custo pela tarifa', () => {
    expect(textoDeHoje(ar(), 0.93)).toBe('Hoje: 8h 10min ligado · 8,1 kWh · R$\u00a07,53');
  });

  it('ar que não mede energia mostra só o tempo', () => {
    expect(textoDeHoje(ar({ kwhHoje: null }), 0.93)).toBe('Hoje: 8h 10min ligado');
  });

  it('ar parado o dia todo mostra zero', () => {
    expect(textoDeHoje(ar({ minutosLigadoHoje: 0, kwhHoje: 0 }), 0.93)).toBe(
      'Hoje: 0min ligado · 0 kWh · R$\u00a00,00',
    );
  });
});
