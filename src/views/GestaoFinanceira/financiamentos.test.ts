import { describe, expect, it } from 'vitest';
import { mesIdx } from '../../lib/financas/parcelas';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import type { ExtratoFinanciamento, ParcelaDoExtrato } from '../../types/contas';
import { formatCurrency } from '../../utils/format';
import {
  andamentoDoFinanciamento,
  faixaDaAntecipacao,
  faltaPagar,
  quandoDaParcela,
  quantidadeValida,
  totaisDosFinanciamentos,
  validarAntecipacao,
} from './financiamentos';

const DEZ_2027 = mesIdx({ ano: 2027, mes: 12 });

const financiamento = (campos: Partial<Financiamento> = {}): Financiamento => ({
  contaId: 'c1',
  descricao: 'Carro',
  valor: 1000,
  parcela: 10,
  total: 48,
  ultima: 48,
  restantes: 38,
  saldo: 38000,
  fimIdx: DEZ_2027,
  antecipadas: 0,
  antecipaveis: 37,
  pessoas: '',
  ...campos,
});

const parcelaDoExtrato = (campos: Partial<ParcelaDoExtrato> = {}): ParcelaDoExtrato => ({
  numero: 1,
  competencia: '2026-03',
  vencimento: '2026-03-10',
  valor: 1000,
  situacao: 'A_VENCER',
  dataPagamento: null,
  ...campos,
});

const resumo = (campos: Partial<ExtratoFinanciamento['resumo']> = {}): ExtratoFinanciamento['resumo'] => ({
  valorTotal: 48000,
  pagas: 10,
  valorPago: 10000,
  antecipadas: 0,
  valorAntecipado: 0,
  atrasadas: 0,
  valorAtrasado: 0,
  aVencer: 38,
  valorAVencer: 38000,
  encerradas: 0,
  valorEncerrado: 0,
  ...campos,
});

describe('totaisDosFinanciamentos', () => {
  it('soma o saldo restante e o valor por mês de todos', () => {
    const lista = [
      financiamento({ saldo: 38000, valor: 1000 }),
      financiamento({ contaId: 'c2', saldo: 1250.5, valor: 250.1 }),
    ];
    expect(totaisDosFinanciamentos(lista)).toEqual({ saldo: 39250.5, porMes: 1250.1 });
  });

  it('lista vazia dá zero', () => {
    expect(totaisDosFinanciamentos([])).toEqual({ saldo: 0, porMes: 0 });
  });
});

describe('andamentoDoFinanciamento com parcelas atrasadas', () => {
  it('mostra quantas estão atrasadas, em vermelho', () => {
    const inicio = financiamento({ parcela: 10, total: 48 });
    expect(andamentoDoFinanciamento(inicio, 1)).toMatchObject({ rotulo: '1 parcela atrasada', tom: 'error' });
    expect(andamentoDoFinanciamento(inicio, 2)).toMatchObject({ rotulo: '2 parcelas atrasadas', tom: 'error' });
  });

  it('o atraso vale mais que "Mais da metade" e "Termina agora"', () => {
    const maisDaMetade = financiamento({ parcela: 40, total: 48 });
    const ultima = financiamento({ parcela: 48, total: 48, restantes: 0 });
    expect(andamentoDoFinanciamento(maisDaMetade, 1).tom).toBe('error');
    expect(andamentoDoFinanciamento(ultima, 1)).toMatchObject({ rotulo: '1 parcela atrasada', termina: true });
  });
});

describe('andamentoDoFinanciamento', () => {
  it('no começo fica "Em dia"', () => {
    const a = andamentoDoFinanciamento(financiamento({ parcela: 10, total: 48 }), 0);
    expect(a).toMatchObject({ termina: false, tom: 'neutral', rotulo: 'Em dia', parcelas: 'Parcela 10 de 48' });
    expect(a.pct).toBeCloseTo(10 / 48);
  });

  it('a partir da metade fica "Mais da metade", contando as antecipadas como pagas', () => {
    expect(andamentoDoFinanciamento(financiamento({ parcela: 24, total: 48 }), 0).rotulo).toBe('Mais da metade');
    expect(andamentoDoFinanciamento(financiamento({ parcela: 23, total: 48 }), 0).rotulo).toBe('Em dia');
    const comAntecipadas = andamentoDoFinanciamento(
      financiamento({ parcela: 20, total: 48, antecipadas: 4, ultima: 44 }),
      0,
    );
    expect(comAntecipadas).toMatchObject({ pct: 0.5, tom: 'brand', rotulo: 'Mais da metade' });
  });

  it('sem parcelas restantes "Termina agora", mesmo antes da metade', () => {
    const a = andamentoDoFinanciamento(financiamento({ parcela: 20, total: 48, ultima: 20, restantes: 0 }), 0);
    expect(a).toMatchObject({ termina: true, tom: 'success', rotulo: 'Termina agora' });
  });

  it('mostra as antecipadas no singular e no plural', () => {
    expect(andamentoDoFinanciamento(financiamento({ antecipadas: 1, ultima: 47 }), 0).parcelas).toBe(
      'Parcela 10 de 48 · 1 antecipada',
    );
    expect(andamentoDoFinanciamento(financiamento({ antecipadas: 3, ultima: 45 }), 0).parcelas).toBe(
      'Parcela 10 de 48 · 3 antecipadas',
    );
  });

  it('mostra em que parcela foi encerrado quando acaba antes do contrato', () => {
    expect(andamentoDoFinanciamento(financiamento({ ultima: 30 }), 0).parcelas).toBe(
      'Parcela 10 de 48 · encerrada na 30ª',
    );
    expect(andamentoDoFinanciamento(financiamento({ antecipadas: 2, ultima: 30 }), 0).parcelas).toBe(
      'Parcela 10 de 48 · 2 antecipadas · encerrada na 30ª',
    );
  });
});

describe('quantidadeValida', () => {
  it('aceita de 1 até o máximo', () => {
    expect(quantidadeValida('1', 5)).toBe(1);
    expect(quantidadeValida('5', 5)).toBe(5);
  });

  it('arredonda para baixo o número quebrado', () => {
    expect(quantidadeValida('2.9', 5)).toBe(2);
  });

  it('recusa zero, negativo, acima do máximo, vazio e texto', () => {
    expect(quantidadeValida('0', 5)).toBeNull();
    expect(quantidadeValida('-1', 5)).toBeNull();
    expect(quantidadeValida('6', 5)).toBeNull();
    expect(quantidadeValida('', 5)).toBeNull();
    expect(quantidadeValida('abc', 5)).toBeNull();
    expect(quantidadeValida('0.5', 5)).toBeNull();
  });

  it('sem parcelas antecipáveis nada é válido', () => {
    expect(quantidadeValida('1', 0)).toBeNull();
  });
});

describe('validarAntecipacao', () => {
  it('monta o pedido com o valor pago informado', () => {
    expect(validarAntecipacao('3', '2.850,00', '2026-03-15', 10)).toEqual({
      ok: true,
      dados: { parcelas: 3, valorPago: 2850, dataPagamento: '2026-03-15' },
    });
  });

  it('valor pago vazio ou só com espaços vai como nulo', () => {
    expect(validarAntecipacao('1', '', '2026-03-15', 10)).toEqual({
      ok: true,
      dados: { parcelas: 1, valorPago: null, dataPagamento: '2026-03-15' },
    });
    expect(validarAntecipacao('1', '   ', '2026-03-15', 10)).toMatchObject({ ok: true, dados: { valorPago: null } });
  });

  it('quantidade fora da faixa pede de 1 ao máximo', () => {
    expect(validarAntecipacao('11', '', '2026-03-15', 10)).toEqual({ ok: false, erro: 'Informe de 1 a 10 parcelas.' });
  });

  it('valor pago zerado é recusado', () => {
    expect(validarAntecipacao('1', '0,00', '2026-03-15', 10)).toEqual({
      ok: false,
      erro: 'O valor pago precisa ser maior que zero.',
    });
  });

  it('sem o dia do pagamento é recusado', () => {
    expect(validarAntecipacao('1', '', '', 10)).toEqual({ ok: false, erro: 'Informe o dia do pagamento.' });
  });

  it('a quantidade é conferida antes do valor e do dia', () => {
    expect(validarAntecipacao('0', '0,00', '', 10)).toEqual({ ok: false, erro: 'Informe de 1 a 10 parcelas.' });
  });
});

describe('faixaDaAntecipacao', () => {
  it('dá baixa nas últimas parcelas, de trás para frente, atravessando a virada do ano', () => {
    expect(faixaDaAntecipacao(financiamento({ ultima: 48, fimIdx: mesIdx({ ano: 2028, mes: 1 }) }), 3)).toBe(
      `Parcelas 46 a 48 (novembro/2027 a janeiro/2028) · ${formatCurrency(3000)} no valor cheio`,
    );
  });

  it('depois de uma antecipação parte da última que ainda será cobrada', () => {
    expect(faixaDaAntecipacao(financiamento({ ultima: 45, antecipadas: 3, valor: 512.34 }), 1)).toBe(
      `Parcelas 45 a 45 (dezembro/2027 a dezembro/2027) · ${formatCurrency(512.34)} no valor cheio`,
    );
  });
});

describe('quandoDaParcela', () => {
  it('a data de pagamento vale para qualquer situação', () => {
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'PAGA', dataPagamento: '2026-03-08' }))).toBe(
      'pago em 08/03/2026',
    );
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'ANTECIPADA', dataPagamento: '2026-01-02' }))).toBe(
      'pago em 02/01/2026',
    );
  });

  it('sem data de pagamento, o texto segue a situação', () => {
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'ANTES_DO_CADASTRO' }))).toBe('antes do cadastro');
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'ANTECIPADA' }))).toBe('vencia em 10/03/2026');
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'ENCERRADA' }))).toBe('não é mais cobrada');
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'A_VENCER' }))).toBe('vence em 10/03/2026');
    expect(quandoDaParcela(parcelaDoExtrato({ situacao: 'ATRASADA' }))).toBe('vence em 10/03/2026');
  });
});

describe('faltaPagar', () => {
  it('sem atrasadas mostra só as a vencer', () => {
    expect(faltaPagar(resumo({ aVencer: 38, valorAVencer: 38000 }))).toEqual({ valor: 38000, detalhe: '38 parcelas' });
    expect(faltaPagar(resumo({ aVencer: 1, valorAVencer: 1000 })).detalhe).toBe('1 parcela');
  });

  it('com atrasadas soma valores e quantidades e destaca as atrasadas', () => {
    expect(faltaPagar(resumo({ aVencer: 36, valorAVencer: 36000, atrasadas: 2, valorAtrasado: 2050.4 }))).toEqual({
      valor: 38050.4,
      detalhe: '38 parcelas · 2 atrasadas',
    });
    expect(faltaPagar(resumo({ aVencer: 0, valorAVencer: 0, atrasadas: 1, valorAtrasado: 1000 }))).toEqual({
      valor: 1000,
      detalhe: '1 parcela · 1 atrasada',
    });
  });

  it('quitado não falta nada', () => {
    expect(faltaPagar(resumo({ aVencer: 0, valorAVencer: 0 }))).toEqual({ valor: 0, detalhe: '0 parcelas' });
  });
});
