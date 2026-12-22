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

export interface Analise {
  refIdx: number;
  totalMes: number;
  totalMesAnterior: number | null;
  variacaoMesAnterior: number | null;
  media6: number | null;
  parcelado: number;
  aVista: number;
  terminamEsteMes: { qtd: number; libera: number };
  orcamento: { valor: number; usadoPct: number; restante: number; diasRestantes: number | null } | null;
  serie12: { idx: number; rotulo: string; valor: number; atual: boolean }[];
  projecaoMapa: Record<number, number>;
  terminosPorMes: Record<number, Termino[]>;
  categorias: { nome: string; valor: number; media: number | null; delta: number | null }[];
  cartoes: { nome: string; valor: number; pct: number }[];
  diasSemana: { dia: string; valor: number }[];
  topGastos: { nome: string; valor: number; detalhe: string }[];
  pctTop5: number;
  recorrentes: { nome: string; valorMensal: number; meses: number }[];
}

export interface Simulacao {
  valorParcela: number;
  primeiraIdx: number;
  ultimaIdx: number;
  comprometidoAntes: number;
  comprometidoDepois: number;
  pctOrcamentoAntes: number | null;
  pctOrcamentoDepois: number | null;
  sugestao: { faturaIdx: number; nomes: string[] } | null;
}
