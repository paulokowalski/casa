import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import type { CompraRegistro } from '../../types/financas';
import { mesIdx } from './parcelas';
import { calcularAnalise, simularCompra, type Analise, type EntradaAnalise } from './analise';

const MAR = mesIdx({ ano: 2026, mes: 3 });
const ABR = MAR + 1;
const MAI = MAR + 2;

const analise = {
  projecaoMapa: { [MAR]: 300, [ABR]: 300, [MAI]: 100 },
  terminosPorMes: { [ABR]: [{ nome: 'TV', valorParcela: 200 }] },
} as unknown as Analise;

describe('simularCompra', () => {
  it('a primeira parcela cai no mês seguinte ao da compra', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', 800);
    expect(s).toMatchObject({
      valorParcela: 100,
      primeiraIdx: MAR,
      ultimaIdx: MAI,
      comprometidoAntes: 300,
      comprometidoDepois: 400,
      pctOrcamentoAntes: 300 / 800,
      pctOrcamentoDepois: 0.5,
    });
  });

  it('sugere esperar o mês em que outras parcelas terminam', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', null);
    expect(s?.sugestao).toEqual({ compraIdx: ABR, nomes: ['TV'] });
  });

  it('compra à vista não tem sugestão', () => {
    expect(simularCompra(analise, 300, 1, '2026-02-10', null)?.sugestao).toBeNull();
  });

  it('sem orçamento não há percentual', () => {
    const s = simularCompra(analise, 300, 3, '2026-02-10', 0);
    expect(s?.pctOrcamentoAntes).toBeNull();
    expect(s?.pctOrcamentoDepois).toBeNull();
  });

  it('recusa valor zerado ou data inválida', () => {
    expect(simularCompra(analise, 0, 3, '2026-02-10', null)).toBeNull();
    expect(simularCompra(analise, -5, 3, '2026-02-10', null)).toBeNull();
    expect(simularCompra(analise, 300, 3, '', null)).toBeNull();
  });

  it('mês sem nada comprometido conta como zero', () => {
    const s = simularCompra(analise, 120, 1, '2026-08-01', null);
    expect(s).toMatchObject({ comprometidoAntes: 0, comprometidoDepois: 120 });
  });
});

describe('calcularAnalise', () => {
  const compra = (campos: Partial<CompraRegistro>): CompraRegistro => ({
    id: 'r',
    nomeProduto: 'Compra',
    valorProduto: 100,
    dataCompra: '2026-03-02',
    numeroParcelas: 1,
    nomePessoaCompra: 'Fulano',
    nomeCartao: 'Nubank',
    ...campos,
  });

  const registros: CompraRegistro[] = [
    compra({ nomeProduto: 'Geladeira', valorProduto: 3000, dataCompra: '2025-11-10', numeroParcelas: 10 }),
    compra({ nomeProduto: 'TV', valorProduto: 1200, dataCompra: '2026-01-05', numeroParcelas: 3 }),
    compra({ nomeProduto: 'Sofá', valorProduto: 1800, dataCompra: '2026-02-01', numeroParcelas: 18 }),
    compra({ nomeProduto: 'Celular [CANCELADA 2/10]', valorProduto: 400, dataCompra: '2026-01-01', numeroParcelas: 2 }),
    ...['2025-12-03', '2026-01-03', '2026-02-03', '2026-03-03'].map((d) =>
      compra({ nomeProduto: 'Streaming', valorProduto: 40, dataCompra: d }),
    ),
    ...['2026-01-08', '2026-02-08'].map((d) => compra({ nomeProduto: 'Academia', valorProduto: 99, dataCompra: d })),
  ];

  type Linha = [string, number, number, number, string?, string?];
  const mes = (valores: Linha[]) =>
    valores.map(([nomeCompra, valorParcela, numeroParcela, numeroTotalParcela, dataCompra, categoria], i) =>
      parcela({
        id: `${nomeCompra}-${i}`,
        nomeCompra,
        valorParcela,
        numeroParcela,
        numeroTotalParcela,
        dataCompra: dataCompra ?? '2026-02-10',
        categoria: categoria ?? 'casa',
        nomeCartao: i % 2 ? 'Inter' : 'Nubank',
      }),
    );

  const parcelasMes = mes([
    ['Geladeira', 300, 4, 10],
    ['TV', 400, 2, 3],
    ['Sofá', 100, 1, 18],
    ['Mercado', 450, 1, 1, '2026-03-07', 'mercado'],
    ['Padaria', 20, 1, 1, '2026-03-06', 'mercado'],
    ['Café', 12, 1, 1, '2026-03-08', 'lazer'],
    ['Lanche', 30, 1, 1, '2026-03-13', 'lazer'],
    ['Pastel', 15, 1, 1, '2026-03-14', 'lazer'],
    ['Sorvete', 18, 1, 1, '2026-03-15', 'lazer'],
    ['Streaming', 40, 1, 1, '2026-03-03', 'assinaturas'],
  ]);
  const anteriores = [
    mes([
      ['Geladeira', 300, 3, 10],
      ['TV', 400, 1, 3],
      ['Mercado', 200, 1, 1, '2026-02-04', 'mercado'],
    ]),
    mes([
      ['Geladeira', 300, 2, 10],
      ['Mercado', 250, 1, 1, '2026-01-04', 'mercado'],
    ]),
    mes([['Geladeira', 300, 1, 10]]),
    [],
    [],
    [],
  ];

  const calcular = (campos: Partial<EntradaAnalise> = {}) =>
    calcularAnalise({
      ref: { ano: 2026, mes: 3 },
      parcelasMes,
      parcelasAnteriores: anteriores,
      registros,
      orcamento: 1500,
      hoje: new Date(2026, 2, 20, 12),
      ...campos,
    });

  it('reparte o mês por cartão, categoria e dia da semana', () => {
    const a = calcular();
    expect(a.cartoes.map((c) => [c.nome, c.valor])).toEqual([
      ['INTER', 917],
      ['NUBANK', 468],
    ]);
    expect(a.cartoes[0].pct).toBeCloseTo(917 / 1385, 10);
    expect(a.categorias.map((c) => [c.nome, c.valor, c.media])).toEqual([
      ['CASA', 800, 433.33],
      ['MERCADO', 470, 150],
      ['LAZER', 75, 0],
      ['ASSINATURAS', 40, 0],
    ]);
    expect(a.categorias[2].delta).toBeNull();
    expect(a.diasSemana.map((d) => d.valor)).toEqual([0, 40, 0, 0, 50, 465, 30]);
    expect(a.pctFimDeSemana).toBeCloseTo(545 / 585, 10);
    expect(a.comprometidoFuturo).toBe(3900);
    expect(a.media6).toBe(559.67);
  });

  it('dá as dicas com a economia de cada uma e a nota do mês', () => {
    const a = calcular();
    expect(a.insights.map((i) => [i.id, i.economia])).toEqual([
      ['cat-CASA', 366.67],
      ['cat-MERCADO', 320],
      ['fds', 81.75],
      ['pequenas', 67.5],
      ['recorrentes', 13.33],
      ['segurar', null],
    ]);
    expect(a.economiaTotal).toBe(849.25);
    expect(a.score).toMatchObject({ nota: 43, rotulo: 'Crítico' });
    expect(a.score.fatores.map((f) => f.ok)).toEqual([null, false, false, false, false]);
  });

  it('sem orçamento a nota não conta o orçamento e as dicas continuam', () => {
    const a = calcular({ orcamento: null, hoje: new Date(2026, 4, 1) });
    expect(a.orcamento).toBeNull();
    expect(a.score).toMatchObject({ nota: 53, rotulo: 'Crítico' });
    expect(a.economiaTotal).toBe(849.25);
    expect(a.projecao12.map((p) => p.rotulo)).toEqual([
      'mar',
      'abr',
      'mai',
      'jun',
      'jul',
      'ago',
      'set',
      'out',
      'nov',
      'dez',
      'jan/27',
      'fev/27',
    ]);
    expect(a.serie12.map((p) => p.rotulo)).toEqual([
      'abr/25',
      'mai/25',
      'jun/25',
      'jul/25',
      'ago/25',
      'set/25',
      'out/25',
      'nov/25',
      'dez/25',
      'jan',
      'fev',
      'mar',
    ]);
  });

  it('sem compras fica tudo vazio e a nota é a máxima', () => {
    const a = calcular({ parcelasMes: [], parcelasAnteriores: [], registros: [] });
    expect(a).toMatchObject({ totalMes: 0, comprometidoFuturo: 0, economiaTotal: 0, cartoes: [], categorias: [] });
    expect(a.proximasTerminar).toEqual([]);
    expect(a.score).toMatchObject({ nota: 100, rotulo: 'Saudável' });
  });

  it('soma o mês e separa parcelado de à vista', () => {
    const a = calcular();
    expect(a.totalMes).toBe(1385);
    expect(a.parcelado).toBe(800);
    expect(a.aVista).toBe(585);
    expect(a.totalMesAnterior).toBe(900);
  });

  it('acha cobranças recorrentes e ignora as de menos de 3 meses', () => {
    expect(calcular().recorrentes).toEqual([{ nome: 'STREAMING', valorMensal: 40, meses: 4 }]);
  });

  it('orçamento do mês corrente conta os dias que faltam', () => {
    expect(calcular().orcamento).toEqual({ valor: 1500, usadoPct: 1385 / 1500, restante: 115, diasRestantes: 11 });
    expect(calcular({ hoje: new Date(2026, 4, 1) }).orcamento?.diasRestantes).toBeNull();
  });

  it('sem compras no mês não dá dica nenhuma', () => {
    const a = calcular({ parcelasMes: [], parcelasAnteriores: [], registros: [] });
    expect(a.insights).toEqual([]);
    expect(a.score.nota).toBe(100);
  });
});
