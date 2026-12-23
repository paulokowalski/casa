import { describe, expect, it } from 'vitest';
import {
  horasDoLimite,
  limiteDaSelecao,
  mostraDesligamento,
  OPCOES_DE_LIMITE,
  textoDoDesligamento,
} from './desligamento';

const ar = (extra: Partial<Parameters<typeof mostraDesligamento>[0]> = {}) => ({
  modo: 'cool',
  ligado: true,
  desatualizado: false,
  recebidoEm: '2026-12-23T21:48:02',
  desligaEm: '2026-12-23T23:40:00',
  ...extra,
});

describe('textoDoDesligamento', () => {
  it('diz a hora e quanto falta a partir da última leitura', () => {
    expect(textoDoDesligamento(ar())).toBe('Desliga às 23:40 (em 1h 52min)');
  });

  it('atravessa a meia-noite e a virada do ano', () => {
    expect(textoDoDesligamento(ar({ recebidoEm: '2026-12-31T23:10:30', desligaEm: '2027-01-01T07:10:00' }))).toBe(
      'Desliga às 07:10 (em 8h)',
    );
  });

  it('no último minuto ainda mostra quanto falta e na hora vira "Desligando..."', () => {
    expect(textoDoDesligamento(ar({ recebidoEm: '2026-12-23T23:39:59' }))).toBe('Desliga às 23:40 (em 1min)');
    expect(textoDoDesligamento(ar({ recebidoEm: '2026-12-23T23:40:00' }))).toBe('Desligando...');
    expect(textoDoDesligamento(ar({ recebidoEm: '2026-12-23T23:45:00' }))).toBe('Desligando...');
  });

  it('com leitura velha mostra só a hora, porque o tempo que falta estaria errado', () => {
    expect(textoDoDesligamento(ar({ desatualizado: true }))).toBe('Desliga às 23:40');
  });

  it('sem programação não tem texto', () => {
    expect(textoDoDesligamento(ar({ desligaEm: null }))).toBeNull();
  });
});

describe('mostraDesligamento', () => {
  it('aparece com o ar ligado, programado ou não', () => {
    expect(mostraDesligamento(ar())).toBe(true);
    expect(mostraDesligamento(ar({ desligaEm: null }))).toBe(true);
  });

  it('sem conexão só aparece se já houver programação, para poder cancelar', () => {
    expect(mostraDesligamento(ar({ modo: 'unavailable', ligado: false }))).toBe(true);
    expect(mostraDesligamento(ar({ modo: 'unavailable', ligado: false, desligaEm: null }))).toBe(false);
  });

  it('desligado não aparece, nem no minuto em que a API ainda não apagou a programação', () => {
    expect(mostraDesligamento(ar({ modo: 'off', ligado: false }))).toBe(false);
    expect(mostraDesligamento(ar({ modo: 'off', ligado: false, desligaEm: null }))).toBe(false);
  });
});

describe('limite de horas ligado', () => {
  it('oferece não avisar e de 4 a 20 horas', () => {
    expect(OPCOES_DE_LIMITE.map((o) => o.rotulo)).toEqual([
      'Não avisar',
      '4 h',
      '6 h',
      '8 h',
      '10 h',
      '12 h',
      '16 h',
      '20 h',
    ]);
  });

  it('não avisar vai como nulo e volta como não avisar', () => {
    expect(horasDoLimite('0')).toBeNull();
    expect(horasDoLimite('16')).toBe(16);
    expect(limiteDaSelecao(null)).toBe(0);
    expect(limiteDaSelecao(16)).toBe(16);
  });
});
