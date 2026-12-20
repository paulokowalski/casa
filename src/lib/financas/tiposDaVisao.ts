import type { Conta, Lancamento, TipoConta } from '../../types/contas';
import type { Parcela } from '../../types/financas';
import type { Tone } from '../../styles/tokens';
import type { MesRef } from './parcelas';

export interface Grupo {
  nome: string;
  valor: number;
  itens: string[];
  cartao?: boolean;
}

export interface FaixaRegra {
  nome: string;
  descricao: string;
  valor: number;
  pct: number;
  meta: number;
  acimaEhBom: boolean;
}

export interface PontoSerie {
  idx: number;
  rotulo: string;
  contas: number;
  cartao: number;
  total: number;
}

export interface Financiamento {
  contaId: string;
  descricao: string;
  valor: number;
  parcela: number;
  total: number;
  ultima: number;
  restantes: number;
  saldo: number;
  fimIdx: number;
  jurosMes: number | null;
  antecipadas: number;
  antecipaveis: number;
}

export interface Insight {
  id: string;
  tone: Tone;
  titulo: string;
  texto: string;
  tag: string;
  economiaMensal?: number;
}

export type SituacaoConta = 'paga' | 'atrasada' | 'hoje' | 'breve' | 'pendente';

export interface LinhaConta {
  chave: string;
  lancamento: Lancamento | null;
  descricao: string;
  detalhe: string;
  categoria: string;
  tipo: TipoConta | 'CARTAO';
  vencimento: string | null;
  valor: number;
  situacao: SituacaoConta | 'cartao';
  paga: boolean;
  diasParaVencer: number | null;
}

export interface VisaoMensal {
  ref: MesRef;
  refIdx: number;
  totalMes: number;
  contasMes: number;
  qtdContas: number;
  cartaoMes: number;
  qtdCartao: number;
  cartoes: string[];
  variacaoTotal: number | null;
  mediaCartao6: number | null;
  renda: number | null;
  sobra: number | null;
  sobraPct: number | null;
  aPagar: number;
  qtdAPagar: number;
  proximoVencimento: string | null;
  grupos: Grupo[];
  regra: FaixaRegra[] | null;
  serie: PontoSerie[];
  financiamentos: Financiamento[];
  insights: Insight[];
  economiaPossivel: number;
  linhas: LinhaConta[];
}

export type BaseDaVisao = Omit<VisaoMensal, 'insights' | 'economiaPossivel'>;

export interface EntradaVisao {
  ref: MesRef;
  lancamentos: Lancamento[];
  contas: Conta[];
  parcelasCartao: Parcela[];
  cartaoPorMes: Map<number, number>;
  renda: number | null;
  faturaPaga: boolean;
  hoje: Date;
}
