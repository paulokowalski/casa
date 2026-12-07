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

export interface FipeHistorico {
  pontos: { referencia: string; rotulo: string; valor: number }[];
  descricao: string;
  atual: number | null;
  variacao12m: number | null;
  perdaMensalMedia: number | null;
  perdaUltimoMes: number | null;
  projecao12m: number | null;
}

export interface Cambio {
  codigo: 'USD' | 'EUR';
  valor: number;
  variacao: number;
  minimo: number;
  maximo: number;
}

export type TomInsight = 'bom' | 'ruim' | 'neutro' | 'info';
export interface InsightDia {
  id: string;
  icone:
    | 'sol'
    | 'grafico'
    | 'dolar'
    | 'carro'
    | 'trofeu'
    | 'conta'
    | 'cartao'
    | 'dica'
    | 'servidor'
    | 'internet'
    | 'aviao'
    | 'etiqueta'
    | 'crianca'
    | 'agenda';
  tom: TomInsight;
  titulo: string;
  texto: string;
  /** 1 urgente, 2 oportunidade, 3 acompanhamento, 4 curiosidade (padrão). */
  prioridade?: number;
  /** Tela onde ver ou resolver. */
  link?: string;
  /** Caixinha para resolver o aviso ali mesmo (ex.: consulta já realizada). */
  acao?: { rotulo: string; executar: () => Promise<unknown> };
}
