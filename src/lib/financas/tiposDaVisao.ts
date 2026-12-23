import type { Conta, Fatura, Lancamento, TipoConta } from '../../types/contas';
import type { Parcela } from '../../types/financas';
import type { Donos } from './dadosDoMes';
import type { CategoriasPorChave } from './orcamentoPorCategoria';
import type { MesRef } from './parcelas';

export interface Grupo {
  nome: string;
  valor: number;
  itens: string[];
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
  antecipadas: number;
  antecipaveis: number;
  pessoas: string;
}

export type SituacaoConta = 'paga' | 'atrasada' | 'hoje' | 'breve' | 'pendente';

export interface LinhaConta {
  chave: string;
  lancamento: Lancamento | null;
  fatura: Fatura | null;
  descricao: string;
  detalhe: string;
  categoria: string;
  tipo: TipoConta | 'CARTAO';
  vencimento: string | null;
  valor: number;
  situacao: SituacaoConta;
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
  semClassificacao: number;
  serie: PontoSerie[];
  financiamentos: Financiamento[];
  linhas: LinhaConta[];
}

export interface EntradaVisao {
  ref: MesRef;
  lancamentos: Lancamento[];
  contas: Conta[];
  parcelasCartao: Parcela[];
  cartaoPorMes: Map<number, number>;
  renda: number | null;
  faturas: Fatura[];
  hoje: Date;
  categorias?: CategoriasPorChave;
  donos?: Donos;
}
