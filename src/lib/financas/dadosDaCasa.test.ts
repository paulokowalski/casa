import { describe, expect, it } from 'vitest';
import { conta, fatura, lancamento, parcela } from '../../test/fabricas';
import { juntarDados, nomesJuntos, pessoasSemRenda, unirFaturas } from './dadosDaCasa';
import type { DadosDoMes } from './dadosDoMes';

const ana = { id: 1, nome: 'ANA' };
const beto = { id: 2, nome: 'BETO' };

const dados = (campos: Partial<DadosDoMes> = {}): DadosDoMes => ({
  lancamentos: [],
  contas: [],
  parcelasCartao: [],
  cartaoPorMes: new Map(),
  renda: null,
  rendaHerdada: false,
  rendaDoCadastro: false,
  rendaIndisponivel: false,
  faturas: [],
  donos: new Map(),
  porPessoa: [],
  ...campos,
});

describe('nomesJuntos', () => {
  it('liga os nomes com vírgula e "e"', () => {
    expect(nomesJuntos([])).toBe('');
    expect(nomesJuntos(['ANA'])).toBe('ANA');
    expect(nomesJuntos(['ANA', 'BETO'])).toBe('ANA e BETO');
    expect(nomesJuntos(['ANA', 'BETO', 'CAIO'])).toBe('ANA, BETO e CAIO');
  });
});

describe('unirFaturas', () => {
  it('soma a fatura do mesmo cartão no mesmo mês, inclusive com crédito', () => {
    const unidas = unirFaturas([
      fatura({ cartaoId: 'azul', total: 100 }),
      fatura({ cartaoId: 'verde', total: 10 }),
      fatura({ cartaoId: 'azul', total: -30 }),
      fatura({ cartaoId: 'azul', total: 5, competencia: '2026-04' }),
    ]);
    expect(unidas.map((f) => [f.cartaoId, f.competencia, f.total])).toEqual([
      ['azul', '2026-03', 70],
      ['verde', '2026-03', 10],
      ['azul', '2026-04', 5],
    ]);
  });
});

describe('juntarDados', () => {
  const daAna = dados({
    renda: 7000,
    rendaDoCadastro: true,
    lancamentos: [
      lancamento({ id: 'l1', contaId: 'c1', valor: 1000 }),
      lancamento({ id: 'l0', contaId: 'c1', valor: 999, competencia: '2026-02' }),
    ],
    contas: [conta({ id: 'c1' })],
    parcelasCartao: [parcela({ valorParcela: 100 })],
    cartaoPorMes: new Map([
      [1, 10],
      [2, 20],
    ]),
    faturas: [fatura({ cartaoId: 'azul', total: 100 })],
  });
  const doBeto = dados({
    renda: 5000,
    lancamentos: [lancamento({ id: 'l2', contaId: 'c2', valor: 400 })],
    contas: [conta({ id: 'c2' })],
    parcelasCartao: [parcela({ valorParcela: 50 })],
    cartaoPorMes: new Map([[2, 5]]),
    faturas: [fatura({ cartaoId: 'azul', total: 50 })],
  });
  const daCasa = () =>
    juntarDados(
      [
        { pessoa: ana, dados: daAna },
        { pessoa: beto, dados: doBeto },
      ],
      '2026-03',
    );

  it('soma a renda e o cartão de cada mês e junta as listas', () => {
    const casa = daCasa();
    expect(casa).toMatchObject({ renda: 12000, rendaHerdada: false, rendaDoCadastro: false });
    expect([...casa.cartaoPorMes]).toEqual([
      [1, 10],
      [2, 25],
    ]);
    expect(casa.lancamentos.map((l) => l.id)).toEqual(['l1', 'l0', 'l2']);
    expect(casa.contas.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(casa.parcelasCartao).toHaveLength(2);
  });

  it('sabe de quem é cada conta e quem usa cada cartão', () => {
    const casa = daCasa();
    expect(casa.faturas.map((f) => f.total)).toEqual([150]);
    expect(casa.donos.get('c1')).toEqual(['ANA']);
    expect(casa.donos.get('c2')).toEqual(['BETO']);
    expect(casa.donos.get('azul')).toEqual(['ANA', 'BETO']);
  });

  it('separa renda, gastos do mês e sobra de cada pessoa', () => {
    expect(daCasa().porPessoa).toEqual([
      { ...ana, renda: 7000, gastos: 1100, sobra: 5900 },
      { ...beto, renda: 5000, gastos: 450, sobra: 4550 },
    ]);
  });

  it('quem não tem renda fica sem sobra, e quem não tem nada fica fora', () => {
    const casa = juntarDados(
      [
        { pessoa: ana, dados: dados({ renda: 0, parcelasCartao: [parcela({ valorParcela: 80 })] }) },
        { pessoa: beto, dados: dados() },
      ],
      '2026-03',
    );
    expect(casa.renda).toBeNull();
    expect(casa.porPessoa).toEqual([{ ...ana, renda: null, gastos: 80, sobra: null }]);
  });

  it('renda que não pôde ser lida vira erro com o nome, nunca soma incompleta', () => {
    const porPessoa = [
      { pessoa: ana, dados: dados({ renda: 7000 }) },
      { pessoa: beto, dados: dados({ rendaIndisponivel: true }) },
    ];
    expect(() => juntarDados(porPessoa, '2026-03')).toThrow('Não foi possível carregar a renda de BETO.');
  });
});

describe('pessoasSemRenda', () => {
  it('traz só quem tem gasto e não tem renda', () => {
    expect(
      pessoasSemRenda([
        { ...ana, renda: null, gastos: 80, sobra: null },
        { ...beto, renda: 100, gastos: 80, sobra: 20 },
        { id: 3, nome: 'CAIO', renda: null, gastos: -5, sobra: null },
      ]),
    ).toEqual(['ANA']);
  });
});
