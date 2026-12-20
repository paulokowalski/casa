import { describe, expect, it } from 'vitest';
import { conta, lancamento } from '../../test/fabricas';
import { calcularVisao, type EntradaVisao } from './visaoMensal';

function entrada(campos: Partial<EntradaVisao> = {}): EntradaVisao {
  return {
    ref: { ano: 2026, mes: 3 },
    lancamentos: [],
    contas: [],
    parcelasCartao: [],
    cartaoPorMes: new Map(),
    renda: 10000,
    faturaPaga: false,
    hoje: new Date(2026, 2, 1, 12),
    ...campos,
  };
}

const idsDe = (campos: Partial<EntradaVisao>) => calcularVisao(entrada(campos)).insights.map((i) => i.id);
const insightDe = (id: string, campos: Partial<EntradaVisao>) =>
  calcularVisao(entrada(campos)).insights.find((i) => i.id === id);

describe('sobra da renda', () => {
  const gasto = (valor: number) => [lancamento({ valor })];

  it('sobra de 20% ou mais não gera aviso', () => {
    expect(idsDe({ lancamentos: gasto(800), renda: 1000 })).not.toContain('sobra');
  });

  it('sobra entre 10% e 20% é atenção', () => {
    expect(insightDe('sobra', { lancamentos: gasto(850), renda: 1000 })).toMatchObject({
      tone: 'warning',
      titulo: expect.stringContaining('Sobra de'),
    });
  });

  it('sobra abaixo de 10% é erro', () => {
    expect(insightDe('sobra', { lancamentos: gasto(950), renda: 1000 })?.tone).toBe('error');
  });

  it('gasto acima da renda diz quanto passou', () => {
    expect(insightDe('sobra', { lancamentos: gasto(1200), renda: 1000 })).toMatchObject({
      tone: 'error',
      titulo: expect.stringContaining('Gastos passaram a renda'),
    });
  });

  it('renda zero conta como não informada', () => {
    expect(idsDe({ renda: 0 })).toContain('renda');
  });
});

describe('conta variável subindo', () => {
  const variavel = (mes: string, valor: number, campos = {}) =>
    lancamento({
      id: mes,
      competencia: `2026-${mes}`,
      vencimento: `2026-${mes}-10`,
      valor,
      valorVariavel: true,
      ...campos,
    });

  it('três meses seguidos subindo 10% ou mais viram economia possível', () => {
    const v = calcularVisao(entrada({ lancamentos: [variavel('01', 100), variavel('02', 105), variavel('03', 120)] }));
    expect(v.insights.find((i) => i.id === 'subindo-c1')).toMatchObject({ tone: 'info', economiaMensal: 20 });
    expect(v.economiaPossivel).toBe(20);
  });

  it('subida menor que 10% no total não avisa', () => {
    expect(idsDe({ lancamentos: [variavel('01', 100), variavel('02', 103), variavel('03', 105)] })).not.toContain(
      'subindo-c1',
    );
  });

  it('com menos de três meses reais não avisa', () => {
    const lancamentos = [variavel('01', 100), variavel('02', 110), variavel('03', 130, { valorEstimado: true })];
    expect(idsDe({ lancamentos })).not.toContain('subindo-c1');
  });

  it('conta variável não entra no aviso de reajuste', () => {
    expect(idsDe({ lancamentos: [variavel('02', 100), variavel('03', 150)] })).not.toContain('reajuste-c1');
  });
});

describe('vencimentos concentrados', () => {
  const pendente = (id: string, dia: string, valor: number) =>
    lancamento({ id, contaId: id, vencimento: `2026-03-${dia}`, valor });

  it('avisa quando mais da metade das contas vence na mesma semana', () => {
    const lancamentos = [pendente('a', '05', 300), pendente('b', '08', 300), pendente('c', '25', 100)];
    expect(insightDe('concentrados', { lancamentos })?.texto).toContain('entre os dias 5 e 8');
  });

  it('contas espalhadas pelo mês não avisam', () => {
    const lancamentos = [pendente('a', '02', 100), pendente('b', '15', 100), pendente('c', '28', 100)];
    expect(idsDe({ lancamentos })).not.toContain('concentrados');
  });

  it('contas já pagas não contam', () => {
    const lancamentos = [
      pendente('a', '05', 300),
      lancamento({ id: 'b', contaId: 'b', vencimento: '2026-03-06', paga: true }),
    ];
    expect(idsDe({ lancamentos })).not.toContain('concentrados');
  });
});

describe('valor estimado', () => {
  it('lista as contas em aberto com valor estimado', () => {
    const lancamentos = [
      lancamento({ id: 'a', contaId: 'a', descricao: 'Água', valorEstimado: true }),
      lancamento({ id: 'b', contaId: 'b', descricao: 'Gás', valorEstimado: true }),
    ];
    expect(insightDe('estimadas', { lancamentos })).toMatchObject({
      titulo: '2 contas com valor estimado',
      texto: expect.stringContaining('Água, Gás'),
    });
  });

  it('conta estimada já paga não pede confirmação', () => {
    expect(idsDe({ lancamentos: [lancamento({ valorEstimado: true, paga: true })] })).not.toContain('estimadas');
  });
});

describe('financiamentos e ordem', () => {
  it('conta que não é parcelada ou não tem fim fica de fora', () => {
    const v = calcularVisao(
      entrada({ contas: [conta({ id: 'r', tipo: 'RECORRENTE' }), conta({ id: 's', competenciaFim: null })] }),
    );
    expect(v.financiamentos).toEqual([]);
  });

  it('ordena os financiamentos pelo saldo, do maior para o menor', () => {
    const v = calcularVisao(
      entrada({ contas: [conta({ id: 'menor', valor: 100 }), conta({ id: 'maior', valor: 900 })] }),
    );
    expect(v.financiamentos.map((f) => f.contaId)).toEqual(['maior', 'menor']);
  });

  it('juros baixos demais para economizar um real não sugerem antecipar', () => {
    expect(idsDe({ contas: [conta({ valor: 10, jurosMes: 0.01 })] })).not.toContain('antecipar-c1');
  });

  it('erros vêm antes de atenção, e atenção antes de dicas', () => {
    const lancamentos = [
      lancamento({ id: 'x1', competencia: '2026-02', vencimento: '2026-02-10', valor: 100 }),
      lancamento({ id: 'x2', valor: 960, valorEstimado: true }),
    ];
    const tons = calcularVisao(entrada({ lancamentos, renda: 1000 })).insights.map((i) => i.tone);
    expect(tons).toEqual(['error', 'warning', 'neutral']);
  });
});
