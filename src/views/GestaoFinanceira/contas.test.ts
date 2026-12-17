import { describe, expect, it } from 'vitest';
import type { FaixaRegra, LinhaConta } from '../../lib/financas/visaoMensal';
import { dentroDaMeta, filtrarContas, situacaoDaLinha, tomDaSobra } from './contas';

const linha = (campos: Partial<LinhaConta> = {}): LinhaConta => ({
  chave: 'l1',
  lancamento: null,
  descricao: 'Luz',
  detalhe: '',
  categoria: 'Casa',
  tipo: 'RECORRENTE',
  vencimento: '2026-03-10',
  valor: 100,
  situacao: 'pendente',
  paga: false,
  diasParaVencer: 5,
  ...campos,
});

const faixa = (campos: Partial<FaixaRegra> = {}): FaixaRegra => ({
  nome: 'Essenciais',
  descricao: 'contas fixas',
  valor: 0,
  pct: 0.5,
  meta: 0.5,
  acimaEhBom: false,
  ...campos,
});

describe('filtrarContas', () => {
  const linhas = [
    linha({ chave: 'luz', tipo: 'RECORRENTE', paga: true }),
    linha({ chave: 'carro', tipo: 'PARCELADA', paga: false }),
    linha({ chave: 'iptu', tipo: 'UNICA', paga: false }),
    linha({ chave: 'cartao', tipo: 'CARTAO', paga: true }),
  ];
  const chaves = (l: LinhaConta[]) => l.map((x) => x.chave);

  it('todas mostra a lista inteira na ordem', () => {
    expect(chaves(filtrarContas(linhas, 'todas'))).toEqual(['luz', 'carro', 'iptu', 'cartao']);
  });

  it('a pagar mostra só as não pagas, incluindo a fatura do cartão aberta', () => {
    expect(chaves(filtrarContas(linhas, 'pagar'))).toEqual(['carro', 'iptu']);
    expect(chaves(filtrarContas([linha({ chave: 'cartao', tipo: 'CARTAO' })], 'pagar'))).toEqual(['cartao']);
  });

  it('pagas mostra só as pagas', () => {
    expect(chaves(filtrarContas(linhas, 'pagas'))).toEqual(['luz', 'cartao']);
  });

  it('todo mês e parceladas filtram pelo tipo da conta', () => {
    expect(chaves(filtrarContas(linhas, 'recorrentes'))).toEqual(['luz']);
    expect(chaves(filtrarContas(linhas, 'parceladas'))).toEqual(['carro']);
  });

  it('lista vazia continua vazia em qualquer filtro', () => {
    expect(filtrarContas([], 'pagar')).toEqual([]);
  });
});

describe('situacaoDaLinha', () => {
  it('paga em verde', () => {
    expect(situacaoDaLinha(linha({ situacao: 'paga' }))).toEqual({ texto: 'Paga', tom: 'success' });
  });

  it('atrasada mostra os dias de atraso no singular e no plural', () => {
    expect(situacaoDaLinha(linha({ situacao: 'atrasada', diasParaVencer: -1 }))).toEqual({
      texto: 'Atrasada 1 dia',
      tom: 'error',
    });
    expect(situacaoDaLinha(linha({ situacao: 'atrasada', diasParaVencer: -12 })).texto).toBe('Atrasada 12 dias');
  });

  it('atrasada sem dias calculados não quebra o texto', () => {
    expect(situacaoDaLinha(linha({ situacao: 'atrasada', diasParaVencer: null })).texto).toBe('Atrasada 0 dias');
  });

  it('vence hoje e vence em breve em amarelo, com singular e plural', () => {
    expect(situacaoDaLinha(linha({ situacao: 'hoje', diasParaVencer: 0 }))).toEqual({
      texto: 'Vence hoje',
      tom: 'warning',
    });
    expect(situacaoDaLinha(linha({ situacao: 'breve', diasParaVencer: 1 })).texto).toBe('Vence em 1 dia');
    expect(situacaoDaLinha(linha({ situacao: 'breve', diasParaVencer: 3 }))).toEqual({
      texto: 'Vence em 3 dias',
      tom: 'warning',
    });
  });

  it('fatura do cartão aberta fica "A pagar" e o resto "Pendente"', () => {
    expect(situacaoDaLinha(linha({ situacao: 'cartao', tipo: 'CARTAO' }))).toEqual({
      texto: 'A pagar',
      tom: 'neutral',
    });
    expect(situacaoDaLinha(linha({ situacao: 'pendente' }))).toEqual({ texto: 'Pendente', tom: 'neutral' });
  });
});

describe('dentroDaMeta', () => {
  it('gasto até a meta está dentro, com meio ponto de folga', () => {
    expect(dentroDaMeta(faixa({ pct: 0.4 }))).toBe(true);
    expect(dentroDaMeta(faixa({ pct: 0.5 }))).toBe(true);
    expect(dentroDaMeta(faixa({ pct: 0.505 }))).toBe(true);
    expect(dentroDaMeta(faixa({ pct: 0.506 }))).toBe(false);
  });

  it('sobra precisa chegar na meta, com o mesmo meio ponto de folga (19,6% aparece como 20%)', () => {
    const sobra = (pct: number) => faixa({ pct, meta: 0.2, acimaEhBom: true });
    expect(dentroDaMeta(sobra(0.35))).toBe(true);
    expect(dentroDaMeta(sobra(0.2))).toBe(true);
    expect(dentroDaMeta(sobra(0.196))).toBe(true);
    expect(dentroDaMeta(sobra(0.195))).toBe(true);
    expect(dentroDaMeta(sobra(0.194))).toBe(false);
    expect(dentroDaMeta(sobra(0))).toBe(false);
  });
});

describe('tomDaSobra', () => {
  it('o mesmo meio ponto de folga da Composição, nos dois limites (19,6% aparece como 20%)', () => {
    expect(tomDaSobra(0.196)).toBe('success');
    expect(tomDaSobra(0.195)).toBe('success');
    expect(tomDaSobra(0.194)).toBe('warning');
    expect(tomDaSobra(0.095)).toBe('warning');
    expect(tomDaSobra(0.094)).toBe('error');
  });

  it('verde a partir de 20% da renda, amarelo de 10% a 20% e vermelho abaixo de 10% ou negativo', () => {
    expect(tomDaSobra(0.5)).toBe('success');
    expect(tomDaSobra(0.2)).toBe('success');
    expect(tomDaSobra(0.19)).toBe('warning');
    expect(tomDaSobra(0.1)).toBe('warning');
    expect(tomDaSobra(0.09)).toBe('error');
    expect(tomDaSobra(0)).toBe('error');
    expect(tomDaSobra(-0.3)).toBe('error');
  });
});
