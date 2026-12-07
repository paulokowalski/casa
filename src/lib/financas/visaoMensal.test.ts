import { describe, expect, it } from 'vitest';
import { conta, lancamento, parcela } from '../../test/fabricas';
import { mesIdx } from './parcelas';
import { calcularVisao, detalheLancamento, situacaoDe, type EntradaVisao } from './visaoMensal';

const MARCO = { ano: 2026, mes: 3 };
const idx = (ano: number, mes: number) => mesIdx({ ano, mes });

function entrada(campos: Partial<EntradaVisao> = {}): EntradaVisao {
  return {
    ref: MARCO,
    lancamentos: [],
    contas: [],
    parcelasCartao: [],
    cartaoPorMes: new Map(),
    renda: 1000,
    faturaPaga: false,
    hoje: new Date(2026, 2, 8, 12),
    ...campos,
  };
}

describe('situacaoDe', () => {
  const hoje = '2026-03-08';
  const venc = (vencimento: string, paga = false) => situacaoDe(lancamento({ vencimento, paga }), hoje);

  it('classifica pelo número de dias até o vencimento', () => {
    expect(venc('2026-03-07')).toEqual({ situacao: 'atrasada', dias: -1 });
    expect(venc('2026-03-08')).toEqual({ situacao: 'hoje', dias: 0 });
    expect(venc('2026-03-15')).toEqual({ situacao: 'breve', dias: 7 });
    expect(venc('2026-03-16')).toEqual({ situacao: 'pendente', dias: 8 });
  });

  it('conta paga é paga, mesmo vencida', () => {
    expect(venc('2026-03-01', true).situacao).toBe('paga');
  });

  it('atravessa a virada do mês e do ano sem errar o dia', () => {
    expect(situacaoDe(lancamento({ vencimento: '2026-11-02' }), '2026-10-30').dias).toBe(3);
    expect(situacaoDe(lancamento({ vencimento: '2027-01-01' }), '2026-12-31').dias).toBe(1);
  });
});

describe('detalheLancamento', () => {
  it('descreve parcela, recorrência e valor estimado', () => {
    expect(detalheLancamento(lancamento({ tipo: 'PARCELADA', numeroParcela: 2, totalParcelas: 5 }))).toBe(
      'Parcela 2 de 5',
    );
    expect(detalheLancamento(lancamento({ tipo: 'PARCELADA', numeroParcela: 5, totalParcelas: 5 }))).toBe(
      'Parcela 5 de 5 · última',
    );
    expect(detalheLancamento(lancamento({ tipo: 'RECORRENTE', debitoAutomatico: true }))).toBe(
      'Todo mês · débito automático',
    );
    expect(detalheLancamento(lancamento({ tipo: 'UNICA', valorEstimado: true }))).toBe(
      'Só neste mês · valor estimado: confirme quando a conta chegar',
    );
  });
});

describe('calcularVisao', () => {
  const doMes = [
    lancamento({ id: 'a', contaId: 'ca', valor: 100, paga: true, vencimento: '2026-03-05' }),
    lancamento({ id: 'b', contaId: 'cb', valor: 200, vencimento: '2026-03-10', categoria: 'Escola' }),
    lancamento({ id: 'c', contaId: 'cc', valor: 150, competencia: '2026-02', vencimento: '2026-02-10' }),
  ];
  const cartao = [parcela({ id: 'p1', valorParcela: 100 }), parcela({ id: 'p2', valorParcela: 50 })];

  it('soma contas e cartão do mês e compara com o mês anterior', () => {
    const v = calcularVisao(
      entrada({ lancamentos: doMes, parcelasCartao: cartao, cartaoPorMes: new Map([[idx(2026, 2), 200]]) }),
    );
    expect(v.contasMes).toBe(300);
    expect(v.cartaoMes).toBe(150);
    expect(v.totalMes).toBe(450);
    expect(v.variacaoTotal).toBeCloseTo(450 / 350 - 1);
    expect(v.sobra).toBe(550);
    expect(v.sobraPct).toBeCloseTo(0.55);
    expect(v.qtdContas).toBe(2);
    expect(v.cartoes).toEqual(['Nubank']);
  });

  it('a pagar inclui as pendentes e a fatura em aberto', () => {
    const aberta = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao }));
    expect(aberta.aPagar).toBe(350);
    expect(aberta.qtdAPagar).toBe(2);
    expect(aberta.proximoVencimento).toBe('2026-03-10');

    const paga = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao, faturaPaga: true }));
    expect(paga.aPagar).toBe(200);
    expect(paga.qtdAPagar).toBe(1);
  });

  it('põe a fatura do cartão como primeira linha e agrupa por categoria', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao }));
    expect(v.linhas.map((l) => l.chave)).toEqual(['cartao', 'a', 'b']);
    expect(v.linhas[0]).toMatchObject({ situacao: 'cartao', valor: 150, detalhe: 'Nubank · 2 lançamentos' });
    expect(v.linhas.find((l) => l.chave === 'a')?.situacao).toBe('paga');
    expect(v.grupos.map((g) => [g.nome, g.valor])).toEqual([
      ['Escola', 200],
      ['Cartão de crédito', 150],
      ['Casa', 100],
    ]);
  });

  it('a série tem 12 meses terminando no mês da tela', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, cartaoPorMes: new Map([[idx(2026, 2), 200]]) }));
    expect(v.serie).toHaveLength(12);
    expect(v.serie.at(-1)).toMatchObject({ idx: idx(2026, 3), contas: 300 });
    expect(v.serie.at(-2)).toMatchObject({ idx: idx(2026, 2), contas: 150, cartao: 200, total: 350 });
  });

  it('sem renda não há sobra nem regra 50/30/20, e pede a renda', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, renda: null }));
    expect(v.renda).toBeNull();
    expect(v.sobra).toBeNull();
    expect(v.regra).toBeNull();
    expect(v.insights.map((i) => i.id)).toContain('renda');
  });

  it('calcula o financiamento pela competência quando o mês não tem lançamento', () => {
    const v = calcularVisao(entrada({ contas: [conta()] }));
    expect(v.financiamentos).toEqual([
      expect.objectContaining({ contaId: 'c1', parcela: 3, total: 12, restantes: 9, saldo: 4500 }),
    ]);
    expect(v.insights.map((i) => i.id)).toContain('juros-c1');
  });

  it('desconta as parcelas antecipadas do que falta', () => {
    const v = calcularVisao(entrada({ contas: [conta({ parcelasAntecipadas: 4, competenciaFim: '2026-08' })] }));
    expect(v.financiamentos[0]).toMatchObject({ restantes: 5, saldo: 2500, antecipadas: 4, ultima: 8 });
  });

  it('conta encerrada antes do fim só conta as parcelas até o encerramento', () => {
    const v = calcularVisao(entrada({ contas: [conta({ competenciaFim: '2026-07', jurosMes: 1.5 })] }));
    expect(v.financiamentos[0]).toMatchObject({ parcela: 3, total: 12, ultima: 7, restantes: 4, saldo: 2000 });
    expect(v.insights.find((i) => i.id === 'antecipar-c1')?.texto).toContain('(7ª)');
  });

  it('conta encerrada com poucas parcelas restantes não sugere informar os juros', () => {
    const v = calcularVisao(entrada({ contas: [conta({ competenciaFim: '2026-07' })] }));
    expect(v.insights.map((i) => i.id)).not.toContain('juros-c1');
  });

  it('no mês do encerramento não falta nada e depois dele a conta some', () => {
    const encerrada = conta({ competenciaFim: '2026-03' });
    expect(calcularVisao(entrada({ contas: [encerrada] })).financiamentos[0]).toMatchObject({ restantes: 0, saldo: 0 });
    expect(calcularVisao(entrada({ ref: { ano: 2026, mes: 4 }, contas: [encerrada] })).financiamentos).toEqual([]);
  });

  it('avisa cartão acima da média e conta a economia possível', () => {
    const anteriores = new Map([
      [idx(2025, 12), 100],
      [idx(2026, 1), 100],
      [idx(2026, 2), 100],
    ]);
    const v = calcularVisao(entrada({ parcelasCartao: cartao, cartaoPorMes: anteriores, renda: 10000 }));
    expect(v.mediaCartao6).toBe(100);
    expect(v.insights[0]).toMatchObject({ id: 'cartao-media', tone: 'error', economiaMensal: 50 });
    expect(v.economiaPossivel).toBe(50);
  });

  it('não calcula média do cartão com menos de 3 meses de histórico', () => {
    const v = calcularVisao(entrada({ parcelasCartao: cartao, cartaoPorMes: new Map([[idx(2026, 2), 100]]) }));
    expect(v.mediaCartao6).toBeNull();
  });

  it('avisa quando um parcelamento termina no mês', () => {
    const ultima = lancamento({ tipo: 'PARCELADA', numeroParcela: 12, totalParcelas: 12, valor: 80 });
    const v = calcularVisao(entrada({ lancamentos: [ultima], renda: 10000 }));
    expect(v.insights.find((i) => i.id === 'terminam')).toMatchObject({ tone: 'success' });
  });

  it('avisa reajuste de conta fixa acima de 3%', () => {
    const v = calcularVisao(
      entrada({
        lancamentos: [
          lancamento({ id: 'x1', competencia: '2026-02', vencimento: '2026-02-10', valor: 100 }),
          lancamento({ id: 'x2', competencia: '2026-03', vencimento: '2026-03-10', valor: 110 }),
        ],
        renda: 10000,
      }),
    );
    expect(v.insights.map((i) => i.id)).toContain('reajuste-c1');
  });
});
