import { describe, expect, it } from 'vitest';
import type { ArResumoDia } from '../../types/arCondicionado';
import { faltasDeMedicao, momentoDe, textoDasFaltas } from './faltaDeMedicao';

const dia = (data: string, extra: Partial<ArResumoDia> = {}): ArResumoDia => ({
  data,
  aparelho: 'climate.q',
  nome: 'Quarto',
  minutosLigado: 60,
  minutosNoMaximo: 0,
  minutosComDados: 1440,
  menorAjustado: null,
  maiorAmbiente: null,
  kwh: 5,
  minutosSemPotencia: 0,
  ...extra,
});
const agora = { data: '2026-12-22', minutos: 600 };
const periodo = { de: '2026-12-20', ate: '2026-12-21' };
const minutos = (dias: ArResumoDia[], p = periodo) => faltasDeMedicao(dias, p, agora).map((f) => [f.nome, f.minutos]);

describe('faltasDeMedicao', () => {
  it('dias completos não têm falta', () => {
    expect(minutos([dia('2026-12-20'), dia('2026-12-21')])).toEqual([]);
  });

  it('soma minutos sem leitura e minutos sem potência', () => {
    expect(minutos([dia('2026-12-20', { minutosComDados: 1340, minutosSemPotencia: 30 }), dia('2026-12-21')])).toEqual([
      ['Quarto', 130],
    ]);
  });

  it('dia com menos de 30 minutos de falta não conta, com 30 conta', () => {
    const quase = dia('2026-12-20', { minutosComDados: 1411 });
    expect(minutos([quase, dia('2026-12-21', { minutosComDados: 1411 })])).toEqual([]);
    expect(minutos([quase, dia('2026-12-21', { minutosComDados: 1410 })])).toEqual([['Quarto', 30]]);
  });

  it('dia inteiro sem leitura depois da primeira conta como 24 horas', () => {
    expect(minutos([dia('2026-12-20')])).toEqual([['Quarto', 1440]]);
  });

  it('dia antes da primeira leitura do aparelho não conta', () => {
    expect(minutos([dia('2026-12-21')])).toEqual([]);
  });

  it('hoje só conta até agora', () => {
    const hoje = { de: '2026-12-22', ate: '2026-12-22' };
    expect(minutos([dia('2026-12-22', { minutosComDados: 600 })], hoje)).toEqual([]);
    expect(minutos([dia('2026-12-22', { minutosComDados: 540 })], hoje)).toEqual([['Quarto', 60]]);
  });

  it('leitura a mais que o esperado hoje não compensa a falta de potência', () => {
    const hoje = { de: '2026-12-22', ate: '2026-12-22' };
    expect(minutos([dia('2026-12-22', { minutosComDados: 620, minutosSemPotencia: 40 })], hoje)).toEqual([
      ['Quarto', 40],
    ]);
  });

  it('ar que não mede energia no período fica de fora', () => {
    expect(minutos([dia('2026-12-20', { kwh: null, minutosSemPotencia: 1440 })])).toEqual([]);
  });

  it('cada ar tem a sua falta', () => {
    const sala = { aparelho: 'climate.s', nome: 'Sala', minutosComDados: 1380 };
    expect(minutos([dia('2026-12-20', { minutosComDados: 1310 }), dia('2026-12-21'), dia('2026-12-21', sala)])).toEqual(
      [
        ['Quarto', 130],
        ['Sala', 60],
      ],
    );
  });

  it('sem leituras não há falta a mostrar', () => {
    expect(minutos([])).toEqual([]);
  });
});

describe('momentoDe', () => {
  it('conta os minutos desde a meia-noite', () => {
    expect(momentoDe(new Date(2026, 11, 22, 10, 5, 59), '2026-12-22')).toEqual({ data: '2026-12-22', minutos: 605 });
    expect(momentoDe(new Date(2026, 11, 22, 0, 0), '2026-12-22').minutos).toBe(0);
  });
});

describe('textoDasFaltas', () => {
  it('diz o tempo e o aparelho', () => {
    expect(textoDasFaltas([{ aparelho: 'q', nome: 'Quarto', minutos: 130 }])).toBe(
      'Sem medição por 2h 10min em Quarto: o consumo real pode ser maior.',
    );
  });

  it('junta vários aparelhos', () => {
    expect(
      textoDasFaltas([
        { aparelho: 'q', nome: 'Quarto', minutos: 130 },
        { aparelho: 's', nome: 'Sala', minutos: 60 },
        { aparelho: 'f', nome: 'Filho', minutos: 30 },
      ]),
    ).toBe('Sem medição por 2h 10min em Quarto, 1h em Sala e 30min em Filho: o consumo real pode ser maior.');
  });

  it('sem faltas não tem texto', () => {
    expect(textoDasFaltas([])).toBeNull();
  });
});
