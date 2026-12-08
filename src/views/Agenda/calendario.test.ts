import { describe, expect, it } from 'vitest';
import { dataLonga, diaMes, diasDoPeriodo, diasEntre, ehExterno, grade, hora, quando } from './calendario';

describe('grade do mês', () => {
  it('tem 6 semanas e começa no domingo antes do dia 1 (mês de 0 a 11)', () => {
    const dias = grade(2026, 11);
    expect(dias).toHaveLength(42);
    expect(dias[0]).toBe('2026-11-29');
    expect(dias).toContain('2026-12-31');
    expect(dias[41]).toBe('2027-01-09');
  });

  it('mês que começa no domingo abre no próprio dia 1', () => {
    expect(grade(2026, 1)[0]).toBe('2026-02-01');
  });
});

describe('períodos', () => {
  it('lista os dias de um período que vira o ano, inclusive', () => {
    expect(diasDoPeriodo('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(diasDoPeriodo('2026-12-07', '2026-12-07')).toEqual(['2026-12-07']);
    expect(diasDoPeriodo('2026-12-07', '2026-12-01')).toEqual(['2026-12-07']);
  });

  it('conta os dias pelo calendário, sem errar no horário de verão', () => {
    expect(diasEntre('2026-02-27', '2026-03-01')).toBe(2);
    expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2);
    expect(diasEntre('2026-12-31', '2026-12-01')).toBe(-30);
  });
});

describe('textos', () => {
  it('fala os dias em palavras', () => {
    expect([0, 1, -1, 4, -2].map(quando)).toEqual(['hoje', 'amanhã', 'ontem', 'em 4 dias', 'há 2 dias']);
  });

  it('data longa com o dia da semana, sem mudar o dia pelo fuso', () => {
    expect(dataLonga('2026-12-07')).toBe('Segunda-feira, 7 de dezembro');
    expect(diaMes('2026-01-05')).toBe('05/01');
  });

  it('hora sem segundos e link de fora', () => {
    expect(hora('09:05:00')).toBe('09:05');
    expect(hora(null)).toBeNull();
    expect(ehExterno('https://exemplo.com')).toBe(true);
    expect(ehExterno('/agenda')).toBe(false);
    expect(ehExterno('javascript:alert(1)')).toBe(false);
  });
});
