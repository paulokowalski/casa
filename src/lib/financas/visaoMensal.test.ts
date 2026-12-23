import { describe, expect, it } from 'vitest';
import { conta, fatura, lancamento, parcela } from '../../test/fabricas';
import { categoriasPorChave } from './orcamentoPorCategoria';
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
    faturas: [],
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

  const azul = fatura({ cartaoId: 'azul', cartao: 'AZUL', vencimento: '2026-03-20', total: 100 });
  const verde = fatura({ cartaoId: 'verde', cartao: 'VERDE', vencimento: '2026-03-02', total: 50 });
  const linhaDe = (campos: Parameters<typeof fatura>[0], hoje = new Date(2026, 2, 8, 12)) =>
    calcularVisao(entrada({ faturas: [fatura(campos)], hoje })).linhas[0];

  it('a pagar soma as contas pendentes e só as faturas não pagas', () => {
    const abertas = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao, faturas: [azul, verde] }));
    expect(abertas).toMatchObject({ aPagar: 350, qtdAPagar: 3, qtdContas: 2, totalMes: 450 });

    const umaPaga = calcularVisao(
      entrada({ lancamentos: doMes, parcelasCartao: cartao, faturas: [azul, { ...verde, paga: true }] }),
    );
    expect(umaPaga).toMatchObject({ aPagar: 300, qtdAPagar: 2, totalMes: 450 });
  });

  it('o próximo vencimento considera as faturas e ignora as atrasadas', () => {
    expect(calcularVisao(entrada({ lancamentos: doMes, faturas: [azul] })).proximoVencimento).toBe('2026-03-10');
    expect(calcularVisao(entrada({ faturas: [azul, verde] })).proximoVencimento).toBe('2026-03-20');
    expect(calcularVisao(entrada({ faturas: [fatura({ vencimento: null })] })).proximoVencimento).toBeNull();
  });

  it('cada cartão tem a sua linha, em ordem de vencimento', () => {
    const semDia = fatura({ cartaoId: 'cinza', cartao: 'CINZA', vencimento: null, total: 10 });
    const v = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao, faturas: [semDia, azul, verde] }));
    expect(v.linhas.map((l) => l.chave)).toEqual([
      'fatura-verde-2026-03',
      'a',
      'b',
      'fatura-azul-2026-03',
      'fatura-cinza-2026-03',
    ]);
    expect(v.linhas[3]).toMatchObject({ descricao: 'Fatura AZUL', valor: 100, vencimento: '2026-03-20', fatura: azul });
    expect(v.linhas.find((l) => l.chave === 'a')?.situacao).toBe('paga');
  });

  it('as compras do cartão entram na categoria delas, somadas às contas', () => {
    const parcelas = [
      parcela({ id: '1', valorParcela: 80, categoria: 'Escola', nomeCartao: 'AZUL' }),
      parcela({ id: '2', valorParcela: 20, categoria: 'Escola', nomeCartao: 'AZUL' }),
      parcela({ id: '3', valorParcela: 40, categoria: 'Mercado', nomeCartao: 'VERDE' }),
      parcela({ id: '4', valorParcela: -50, categoria: 'Mercado', nomeCartao: 'VERDE' }),
      parcela({ id: '5', valorParcela: 5, categoria: undefined, nomeCartao: 'VERDE' }),
    ];
    const v = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: parcelas }));
    expect(v.grupos).toEqual([
      { nome: 'Escola', valor: 300, itens: ['Luz', 'Cartão AZUL'] },
      { nome: 'Casa', valor: 100, itens: ['Luz'] },
      { nome: 'Outros', valor: 5, itens: ['Cartão VERDE'] },
      { nome: 'Mercado', valor: -10, itens: ['Cartão VERDE'] },
    ]);
    expect(v.grupos.reduce((t, g) => t + g.valor, 0)).toBe(v.totalMes);
  });

  it('a categoria em maiúsculas do cartão é a mesma da conta', () => {
    const lancamentos = [
      lancamento({ id: 't', valor: 100, descricao: 'Ônibus', categoria: 'Transporte' }),
      lancamento({ id: 'o', valor: 30, descricao: 'Presente', categoria: null }),
    ];
    const parcelas = [
      parcela({ id: '1', valorParcela: 50, categoria: 'TRANSPORTE', nomeCartao: 'AZUL' }),
      parcela({ id: '2', valorParcela: 20, categoria: 'OUTROS', nomeCartao: 'AZUL' }),
    ];
    expect(calcularVisao(entrada({ lancamentos, parcelasCartao: parcelas })).grupos).toEqual([
      { nome: 'Transporte', valor: 150, itens: ['Ônibus', 'Cartão AZUL'] },
      { nome: 'Outros', valor: 50, itens: ['Presente', 'Cartão AZUL'] },
    ]);
  });

  it('categoria só do cartão aparece com o nome do cadastro', () => {
    const parcelas = [parcela({ valorParcela: 50, categoria: 'SAÚDE', nomeCartao: 'AZUL' })];
    const categorias = categoriasPorChave([{ id: '1', nome: 'Saúde', grupo: null }]);
    expect(calcularVisao(entrada({ parcelasCartao: parcelas, categorias })).grupos[0].nome).toBe('Saúde');
    expect(calcularVisao(entrada({ parcelasCartao: parcelas })).grupos[0].nome).toBe('SAÚDE');
  });

  it('sem classificação, a regra 50/30/20 é a de sempre: contas essenciais e cartão estilo de vida', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: cartao }));
    expect(v.regra?.map((r) => [r.nome, r.valor, r.pct])).toEqual([
      ['Essenciais', 300, 0.3],
      ['Estilo de vida', 150, 0.15],
      ['Sobra / reserva', 550, 0.55],
    ]);
    expect(v.semClassificacao).toBe(450);
  });

  it('com classificação, a regra segue a categoria', () => {
    const categorias = categoriasPorChave([
      { id: '1', nome: 'Escola', grupo: 'ESTILO_DE_VIDA' },
      { id: '2', nome: 'Mercado', grupo: 'ESSENCIAL' },
    ]);
    const parcelas = [parcela({ valorParcela: 60, categoria: 'Mercado' })];
    const v = calcularVisao(entrada({ lancamentos: doMes, parcelasCartao: parcelas, categorias }));
    expect(v.regra?.map((r) => r.valor)).toEqual([160, 200, 640]);
    expect(v.semClassificacao).toBe(100);
  });

  it('na visão da casa, contas, faturas e financiamentos dizem de quem são', () => {
    const donos = new Map([
      ['ca', ['ANA']],
      ['azul', ['ANA', 'BETO']],
      ['f1', ['BETO']],
    ]);
    const v = calcularVisao(
      entrada({ lancamentos: [doMes[0]], faturas: [azul], contas: [conta({ id: 'f1' })], donos }),
    );
    expect(v.linhas.map((l) => l.detalhe)).toEqual(['ANA · Todo mês', 'ANA e BETO · 0 lançamentos']);
    expect(v.financiamentos[0].pessoas).toBe('BETO');
    expect(calcularVisao(entrada({ contas: [conta({ id: 'f1' })] })).financiamentos[0].pessoas).toBe('');
  });

  it('a linha da fatura conta só os lançamentos do cartão dela', () => {
    const parcelas = [parcela({ id: '1', nomeCartao: 'AZUL' }), parcela({ id: '2', nomeCartao: 'VERDE' })];
    const v = calcularVisao(entrada({ parcelasCartao: parcelas, faturas: [azul] }));
    expect(v.linhas[0].detalhe).toBe('1 lançamento');
  });

  it('fatura vencida e não paga fica atrasada; paga fica paga', () => {
    expect(linhaDe({ vencimento: '2026-03-05' })).toMatchObject({ situacao: 'atrasada', diasParaVencer: -3 });
    expect(linhaDe({ vencimento: '2026-03-05', paga: true })).toMatchObject({ situacao: 'paga', paga: true });
  });

  it('cartão sem vencimento fica pendente até o fim do mês e atrasado depois', () => {
    const semDia = { vencimento: null };
    expect(linhaDe(semDia, new Date(2026, 2, 31, 12))).toMatchObject({
      vencimento: null,
      situacao: 'pendente',
      detalhe: '0 lançamentos · sem vencimento',
    });
    expect(linhaDe(semDia, new Date(2026, 3, 1, 12))).toMatchObject({ situacao: 'atrasada', diasParaVencer: -1 });
  });

  it('fatura zerada ou negativa não vira linha nem conta a pagar', () => {
    const v = calcularVisao(entrada({ faturas: [fatura({ total: 0 }), fatura({ cartaoId: 'k2', total: -30 })] }));
    expect(v).toMatchObject({ linhas: [], aPagar: 0, qtdAPagar: 0 });
  });

  it('a série tem 12 meses terminando no mês da tela', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, cartaoPorMes: new Map([[idx(2026, 2), 200]]) }));
    expect(v.serie).toHaveLength(12);
    expect(v.serie.at(-1)).toMatchObject({ idx: idx(2026, 3), contas: 300 });
    expect(v.serie.at(-2)).toMatchObject({ idx: idx(2026, 2), contas: 150, cartao: 200, total: 350 });
  });

  it('sem renda não há sobra nem regra 50/30/20', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, renda: null }));
    expect(v.renda).toBeNull();
    expect(v.sobra).toBeNull();
    expect(v.regra).toBeNull();
  });

  it('renda zero conta como não informada', () => {
    const v = calcularVisao(entrada({ lancamentos: doMes, renda: 0 }));
    expect(v).toMatchObject({ renda: null, sobra: null, sobraPct: null, regra: null });
  });

  it('conta que não é parcelada ou não tem fim fica fora dos financiamentos', () => {
    const contas = [conta({ id: 'r', tipo: 'RECORRENTE' }), conta({ id: 's', competenciaFim: null })];
    expect(calcularVisao(entrada({ contas })).financiamentos).toEqual([]);
  });

  it('ordena os financiamentos pelo saldo, do maior para o menor', () => {
    const contas = [conta({ id: 'menor', valor: 100 }), conta({ id: 'maior', valor: 900 })];
    expect(calcularVisao(entrada({ contas })).financiamentos.map((f) => f.contaId)).toEqual(['maior', 'menor']);
  });

  it('calcula o financiamento pela competência quando o mês não tem lançamento', () => {
    const v = calcularVisao(entrada({ contas: [conta()] }));
    expect(v.financiamentos).toEqual([
      expect.objectContaining({ contaId: 'c1', parcela: 3, total: 12, restantes: 9, saldo: 4500 }),
    ]);
  });

  it('desconta as parcelas antecipadas do que falta', () => {
    const v = calcularVisao(entrada({ contas: [conta({ parcelasAntecipadas: 4, competenciaFim: '2026-08' })] }));
    expect(v.financiamentos[0]).toMatchObject({ restantes: 5, saldo: 2500, antecipadas: 4, ultima: 8 });
  });

  it('conta encerrada antes do fim só conta as parcelas até o encerramento', () => {
    const v = calcularVisao(entrada({ contas: [conta({ competenciaFim: '2026-07' })] }));
    expect(v.financiamentos[0]).toMatchObject({ parcela: 3, total: 12, ultima: 7, restantes: 4, saldo: 2000 });
  });

  it('no mês do encerramento não falta nada e depois dele a conta some', () => {
    const encerrada = conta({ competenciaFim: '2026-03' });
    expect(calcularVisao(entrada({ contas: [encerrada] })).financiamentos[0]).toMatchObject({ restantes: 0, saldo: 0 });
    expect(calcularVisao(entrada({ ref: { ano: 2026, mes: 4 }, contas: [encerrada] })).financiamentos).toEqual([]);
  });

  it('calcula a média do cartão com 3 meses de histórico', () => {
    const anteriores = new Map([
      [idx(2025, 12), 100],
      [idx(2026, 1), 100],
      [idx(2026, 2), 100],
    ]);
    const v = calcularVisao(entrada({ parcelasCartao: cartao, cartaoPorMes: anteriores, renda: 10000 }));
    expect(v.mediaCartao6).toBe(100);
  });

  it('não calcula média do cartão com menos de 3 meses de histórico', () => {
    const v = calcularVisao(entrada({ parcelasCartao: cartao, cartaoPorMes: new Map([[idx(2026, 2), 100]]) }));
    expect(v.mediaCartao6).toBeNull();
  });
});
