import type { CompraRegistro, Parcela } from '../../../types/financas';
import type { MesRef } from '../parcelas';

export type { Parcela, CompraRegistro };

export interface Termino {
  nome: string;
  valorParcela: number;
}

export interface EntradaAnalise {
  ref: MesRef;
  parcelasMes: Parcela[];
  parcelasAnteriores: Parcela[][];
  registros: CompraRegistro[];
  orcamento: number | null;
  hoje: Date;
}

export interface FatorSaude {
  texto: string;
  ok: boolean | null;
}

export type TipoInsight =
  'categoria' | 'recorrente' | 'pequenas' | 'fimDeSemana' | 'segurar' | 'parcelado' | 'positivo';

export interface Insight {
  id: string;
  tipo: TipoInsight;
  titulo: string;
  descricao: string;
  economia: number | null;
  destaque?: boolean;
}

export interface Analise {
  refIdx: number;
  totalMes: number;
  totalMesAnterior: number | null;
  variacaoMesAnterior: number | null;
  media6: number | null;
  parcelado: number;
  aVista: number;
  pctParcelado: number;
  comprometidoFuturo: number;
  qtdComprasComprometidas: number;
  quitadoEmIdx: number | null;
  terminamEsteMes: { qtd: number; libera: number };
  orcamento: { valor: number; usadoPct: number; restante: number; diasRestantes: number | null } | null;
  serie12: { idx: number; rotulo: string; valor: number; atual: boolean }[];
  projecao12: { idx: number; rotulo: string; valor: number; libera: number }[];
  projecaoMapa: Record<number, number>;
  terminosPorMes: Record<number, Termino[]>;
  proximasTerminar: {
    nome: string;
    parcelaAtual: number;
    total: number;
    valorParcela: number;
    fimIdx: number;
    progresso: number;
  }[];
  categorias: { nome: string; valor: number; media: number | null; delta: number | null }[];
  cartoes: { nome: string; valor: number; pct: number }[];
  diasSemana: { dia: string; valor: number }[];
  pctFimDeSemana: number;
  topGastos: { nome: string; valor: number; detalhe: string }[];
  pctTop5: number;
  recorrentes: { nome: string; valorMensal: number; meses: number }[];
  totalRecorrente: number;
  pequenas: { qtd: number; total: number };
  score: { nota: number; rotulo: 'Saudável' | 'Atenção' | 'Crítico'; fatores: FatorSaude[]; dica: string };
  insights: Insight[];
  economiaTotal: number;
}

export interface Simulacao {
  valorParcela: number;
  primeiraIdx: number;
  ultimaIdx: number;
  comprometidoAntes: number;
  comprometidoDepois: number;
  pctOrcamentoAntes: number | null;
  pctOrcamentoDepois: number | null;
  sugestao: { compraIdx: number; nomes: string[] } | null;
}
