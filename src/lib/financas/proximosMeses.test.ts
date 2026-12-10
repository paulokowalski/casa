import { describe, expect, it } from 'vitest';
import { lancamento, parcela } from '../../test/fabricas';
import { calcularFuturo } from './futuro';
import { mesIdx } from './parcelas';
import { calcularProximosMeses, type MesFuturo } from './proximosMeses';

const MAR = mesIdx({ ano: 2026, mes: 3 });

const meses: MesFuturo[] = [
  {
    idx: MAR + 1,
    parcelas: [
      parcela({ nomeCompra: 'TV', valorParcela: 100, numeroParcela: 5, numeroTotalParcela: 5 }),
      parcela({ nomeCompra: 'Sofá', valorParcela: 200, numeroParcela: 2, numeroTotalParcela: 4 }),
    ],
  },
  { idx: MAR, parcelas: [parcela({ nomeCompra: 'Sofá', valorParcela: 200, numeroParcela: 1, numeroTotalParcela: 4 })] },
  {
    idx: MAR + 2,
    parcelas: [
      parcela({ nomeCompra: 'Sofá [CANCELADA 3/4]', valorParcela: 200, numeroParcela: 3, numeroTotalParcela: 3 }),
    ],
  },
  { idx: MAR + 3, parcelas: [] },
];

describe('calcularProximosMeses', () => {
  it('soma cada mês em ordem e acha o mais pesado', () => {
    const p = calcularProximosMeses(meses, 1000);
    expect(p.pontos.map((x) => [x.idx, x.total, x.livre])).toEqual([
      [MAR, 200, 800],
      [MAR + 1, 300, 700],
      [MAR + 2, 200, 800],
      [MAR + 3, 0, 1000],
    ]);
    expect(p.comprometido).toBe(700);
    expect(p.media).toBe(175);
    expect(p.maisPesado).toEqual({ idx: MAR + 1, total: 300 });
  });

  it('diz quando fica livre de parcelas e se ainda continua depois da janela', () => {
    const p = calcularProximosMeses(meses, null);
    expect(p.livreDeParcelasIdx).toBe(MAR + 3);
    expect(p.continuaDepois).toBe(false);
    expect(calcularProximosMeses(meses.slice(0, 3), null).continuaDepois).toBe(true);
  });

  it('lista as compras que terminam, sem a marcação de cancelada', () => {
    const p = calcularProximosMeses(meses, null);
    expect(p.terminam.map((t) => [t.idx, t.nome, t.parcela, t.libera])).toEqual([
      [MAR + 1, 'TV', '5 de 5', 100],
      [MAR + 2, 'Sofá', '3 de 3', 200],
    ]);
  });

  it('conta cada compra uma vez, mesmo aparecendo em vários meses', () => {
    expect(calcularProximosMeses(meses, null).qtdCompras).toBe(3);
  });

  it('sem orçamento não calcula o que fica livre', () => {
    const p = calcularProximosMeses(meses, 0);
    expect(p.orcamento).toBeNull();
    expect(p.pontos.every((x) => x.livre === 0)).toBe(true);
  });

  it('sem nenhuma parcela não tem mês mais pesado', () => {
    const p = calcularProximosMeses([{ idx: MAR, parcelas: [] }], null);
    expect(p).toMatchObject({ comprometido: 0, maisPesado: null, livreDeParcelasIdx: null, terminam: [] });
    expect(calcularProximosMeses([], null).media).toBe(0);
  });
});

describe('calcularFuturo', () => {
  const lancamentos = [
    lancamento({ competencia: '2026-04', valor: 500 }),
    lancamento({ competencia: '2026-04', valor: 150.5 }),
    lancamento({ competencia: '2026-03', valor: 999 }),
  ];

  it('mostra os 12 meses seguintes ao da tela, com contas, parcelas e sobra', () => {
    const f = calcularFuturo(MAR, lancamentos, meses, 2000);
    expect(f.pontos).toHaveLength(12);
    expect(f.pontos[0]).toMatchObject({ idx: MAR + 1, contas: 650.5, parcelas: 300, total: 950.5, sobra: 1049.5 });
    expect(f.pontos[1]).toMatchObject({ idx: MAR + 2, contas: 0, parcelas: 200, sobra: 1800 });
    expect(f.pontos.at(-1)?.idx).toBe(MAR + 12);
  });

  it('sem renda não calcula a sobra', () => {
    const f = calcularFuturo(MAR, lancamentos, meses, null);
    expect(f.renda).toBeNull();
    expect(f.pontos.every((p) => p.sobra === null)).toBe(true);
  });
});
