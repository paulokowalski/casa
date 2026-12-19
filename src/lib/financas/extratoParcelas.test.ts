import { describe, expect, it } from 'vitest';
import { descricaoDaVida, filtrosComParcelas, linhasPorAno, totalDasParcelas, trechosDaVida } from './extratoParcelas';

const linha = (numero: number, competencia: string, situacao: string, valor = 100) => ({
  numero,
  competencia,
  situacao,
  valor,
});

const LINHAS = [
  linha(1, '2025-11', 'PAGA'),
  linha(2, '2025-12', 'PAGA'),
  linha(3, '2026-01', 'ABERTA', 150),
  linha(4, '2026-02', 'FUTURA'),
];

const SITUACOES = {
  PAGA: { plural: 'pagas', tone: 'success' },
  ANTECIPADA: { plural: 'pagas', tone: 'success' },
  ABERTA: { plural: 'a vencer', tone: 'warning' },
  FUTURA: { plural: 'a vencer', tone: 'warning' },
  CANCELADA: { plural: 'canceladas', tone: 'neutral' },
};

describe('filtrosComParcelas', () => {
  it('esconde o filtro que não tem nenhuma parcela', () => {
    const filtros = [
      { id: 'pagas', situacoes: ['PAGA'] },
      { id: 'canceladas', situacoes: ['CANCELADA'] },
    ];
    expect(filtrosComParcelas(filtros, LINHAS).map((f) => f.id)).toEqual(['pagas']);
  });
});

describe('linhasPorAno', () => {
  it('agrupa as parcelas pelo ano, na ordem em que vieram', () => {
    expect(linhasPorAno(LINHAS).map(([ano, doAno]) => [ano, doAno.map((l) => l.numero)])).toEqual([
      ['2025', [1, 2]],
      ['2026', [3, 4]],
    ]);
  });

  it('com filtro fica só com as situações dele', () => {
    expect(linhasPorAno(LINHAS, ['ABERTA']).map(([ano, doAno]) => [ano, doAno.map((l) => l.numero)])).toEqual([
      ['2026', [3]],
    ]);
  });

  it('filtro sem parcela deixa a lista vazia', () => {
    expect(linhasPorAno(LINHAS, ['CANCELADA'])).toEqual([]);
  });
});

describe('totalDasParcelas', () => {
  it('soma os valores', () => {
    expect(totalDasParcelas(LINHAS)).toBe(450);
    expect(totalDasParcelas([])).toBe(0);
  });
});

describe('trechosDaVida e descricaoDaVida', () => {
  it('junta as situações com o mesmo plural e mantém a ordem das situações', () => {
    const trechos = trechosDaVida([...LINHAS, linha(5, '2026-03', 'ANTECIPADA')], SITUACOES);
    expect(trechos).toEqual([
      { nome: 'pagas', quantidade: 3, tom: 'success' },
      { nome: 'a vencer', quantidade: 2, tom: 'warning' },
    ]);
    expect(descricaoDaVida(trechos)).toBe('3 pagas, 2 a vencer');
  });

  it('situação desconhecida não entra na barra', () => {
    expect(trechosDaVida([linha(1, '2026-01', 'OUTRA')], SITUACOES)).toEqual([]);
  });
});
