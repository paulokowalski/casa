export type TipoConta = 'RECORRENTE' | 'PARCELADA' | 'UNICA';

export type Competencia = string;

export interface Conta {
  id: string;
  pessoaId: number;
  categoriaId: string | null;
  categoria: string | null;
  descricao: string;
  tipo: TipoConta;
  valor: number;
  diaVencimento: number;
  competenciaInicio: Competencia;
  competenciaFim: Competencia | null;
  parcelaInicial: number | null;
  totalParcelas: number | null;
  jurosMes: number | null;
  valorVariavel: boolean;
  debitoAutomatico: boolean;
  ativa: boolean;
  parcelaAtual: number | null;
  parcelasRestantes: number | null;
  saldoRestante: number | null;
  /** PARCELADA: últimas parcelas pagas antes do vencimento. */
  parcelasAntecipadas: number;
  /** PARCELADA: quantas das últimas parcelas ainda dá para antecipar. */
  parcelasAntecipaveis: number;
}

/** Últimas parcelas de um financiamento pagas antes do vencimento. */
export interface AntecipacaoInput {
  parcelas: number;
  /** Vira um gasto pago no mês do pagamento; nulo = não registra. */
  valorPago: number | null;
  dataPagamento: string;
}

export type SituacaoParcela = 'ANTES_DO_CADASTRO' | 'PAGA' | 'ATRASADA' | 'A_VENCER' | 'ANTECIPADA' | 'ENCERRADA';

export interface ParcelaDoExtrato {
  numero: number;
  competencia: Competencia;
  vencimento: string;
  valor: number;
  situacao: SituacaoParcela;
  dataPagamento: string | null;
}

/** Vida de um financiamento: todas as parcelas, da primeira à última do contrato. */
export interface ExtratoFinanciamento {
  contaId: string;
  descricao: string;
  categoria: string | null;
  valorParcela: number;
  totalParcelas: number;
  jurosMes: number | null;
  debitoAutomatico: boolean;
  primeiroMes: Competencia;
  ultimoMes: Competencia;
  ultimoMesOriginal: Competencia;
  resumo: {
    valorTotal: number;
    pagas: number;
    valorPago: number;
    antecipadas: number;
    valorAntecipado: number;
    atrasadas: number;
    valorAtrasado: number;
    aVencer: number;
    valorAVencer: number;
    /** Parcelas que deixaram de ser cobradas porque a conta foi encerrada antes do fim. */
    encerradas: number;
    valorEncerrado: number;
  };
  parcelas: ParcelaDoExtrato[];
}

export interface ContaInput {
  pessoaId: number;
  categoriaId: string | null;
  descricao: string;
  tipo: TipoConta;
  valor: number;
  diaVencimento: number;
  competenciaInicio: Competencia;
  competenciaFim?: Competencia | null;
  parcelaInicial?: number | null;
  totalParcelas?: number | null;
  jurosMes?: number | null;
  valorVariavel: boolean;
  debitoAutomatico: boolean;
}

export interface Lancamento {
  id: string;
  contaId: string;
  descricao: string;
  categoria: string | null;
  tipo: TipoConta;
  competencia: Competencia;
  vencimento: string;
  numeroParcela: number | null;
  totalParcelas: number | null;
  valor: number;
  valorEstimado: boolean;
  paga: boolean;
  dataPagamento: string | null;
  debitoAutomatico: boolean;
  valorVariavel: boolean;
  /** PARCELADA: última parcela, contando as antecipadas. */
  ultimaParcela?: boolean;
}

export interface LancamentoInput {
  paga?: boolean;
  valor?: number;
  dataPagamento?: string;
}

export interface Fatura {
  cartaoId: string;
  cartao: string;
  competencia: Competencia;
  vencimento: string | null;
  total: number;
  paga: boolean;
  dataPagamento: string | null;
}

/** Teto de gastos no cartão no mês: mesma regra da renda (valor do mês, herdado ou do cadastro). */
export interface OrcamentoCartao {
  competencia: Competencia;
  valor: number | null;
  origem: Competencia | null;
  herdado: boolean;
  doCadastro: boolean;
}

export interface Renda {
  competencia: Competencia;
  valor: number | null;
  origem: Competencia | null;
  herdada: boolean;
  /** O mês não tem valor próprio: vale a renda do cadastro da pessoa. */
  doCadastro: boolean;
}
