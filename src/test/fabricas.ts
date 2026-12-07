import type { Conta, Lancamento } from '../types/contas';
import type { Parcela } from '../types/financas';

export function lancamento(campos: Partial<Lancamento> = {}): Lancamento {
  return {
    id: 'l1',
    contaId: 'c1',
    descricao: 'Luz',
    categoria: 'Casa',
    tipo: 'RECORRENTE',
    competencia: '2026-03',
    vencimento: '2026-03-10',
    numeroParcela: null,
    totalParcelas: null,
    valor: 100,
    valorEstimado: false,
    paga: false,
    dataPagamento: null,
    debitoAutomatico: false,
    valorVariavel: false,
    ...campos,
  };
}

export function conta(campos: Partial<Conta> = {}): Conta {
  return {
    id: 'c1',
    pessoaId: 1,
    categoriaId: null,
    categoria: 'Casa',
    descricao: 'Financiamento',
    tipo: 'PARCELADA',
    valor: 500,
    diaVencimento: 10,
    competenciaInicio: '2026-01',
    competenciaFim: '2026-12',
    parcelaInicial: 1,
    totalParcelas: 12,
    jurosMes: null,
    valorVariavel: false,
    debitoAutomatico: false,
    ativa: true,
    parcelaAtual: null,
    parcelasRestantes: null,
    saldoRestante: null,
    parcelasAntecipadas: 0,
    parcelasAntecipaveis: 0,
    ...campos,
  };
}

export function parcela(campos: Partial<Parcela> = {}): Parcela {
  return {
    id: 'p1',
    dataParcela: '2026-03-01',
    dataCompra: '2026-01-15',
    nomeCompra: 'Geladeira',
    nomeCartao: 'Nubank',
    nomePessoa: 'Fulano',
    numeroParcela: 2,
    numeroTotalParcela: 10,
    ultimaParcela: 'NÃO',
    valorFaltante: 800,
    valorParcela: 100,
    valorTotal: 1000,
    ...campos,
  };
}
