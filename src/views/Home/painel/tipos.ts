import type { VariacaoFipe } from '../../../lib/veiculos/historicoFipe';

export type Status = 'loading' | 'ok' | 'erro';

export interface Hoje {
  ano: number;
  mes: number;
  dia: number;
  hora: number;
  iso: string;
}

export interface SolarHoje {
  kwh: number | null;
  curva: { horario: string; potencia: number }[];
  pico: { potencia: number; horario: string } | null;
  agora: { potencia: number; horario: string } | null;
}

export interface SolarMes {
  /** kWh de cada dia do mês já com leitura (1 = dia 1). */
  porDia: Record<number, number>;
  acumulado: number;
  mediaDiaria: number | null;
  previsao: number | null;
  diasNoMes: number;
}

export interface SolarAno {
  atual: number[];
  anterior: number[];
  ytdAtual: number;
  ytdAnterior: number;
  melhorMes: { idx: number; valor: number } | null;
}

export interface FipeDoCarro {
  id: string;
  nome: string;
  descricao: string;
  pontos: { rotulo: string; valor: number }[];
  atual: number | null;
  variacao: VariacaoFipe | null;
  projecao12m: number | null;
}

export interface FipeHistorico {
  carros: FipeDoCarro[];
  total: number | null;
  descricao: string;
}

export interface Cambio {
  codigo: 'USD' | 'EUR';
  valor: number;
  variacao: number;
  minimo: number;
  maximo: number;
}
