export type Esforco = 'SEM_DADOS' | 'DESLIGADO' | 'BAIXO' | 'MEDIO' | 'MAXIMO';
export type NivelAlerta = 'CRITICO' | 'ATENCAO' | 'AVISO';
export type TipoAlerta = 'COMPRESSOR_NO_MAXIMO' | 'AJUSTE_BAIXO' | 'SEM_LEITURA';

export interface ArAparelho {
  aparelho: string;
  nome: string;
  modo: string;
  ligado: boolean;
  ajustado: number | null;
  ambiente: number | null;
  filtro: number | null;
  esforco: Esforco;
  recebidoEm: string;
  desatualizado: boolean;
  desde: string;
  minutosLigadoHoje: number;
  minutosNoMaximo: number;
  potencia: number | null;
  kwhHoje: number | null;
  potenciaNominal: number | null;
  referencia: number | null;
}

export interface ArAlerta {
  aparelho: string;
  nome: string;
  nivel: NivelAlerta;
  tipo: TipoAlerta;
  titulo: string;
  detalhe: string;
  desde: string | null;
}

export interface ArAgora {
  aparelhos: ArAparelho[];
  alertas: ArAlerta[];
}

export interface ArPonto {
  horario: string;
  ligado: number | null;
  ajustado: number | null;
  ambiente: number | null;
  esforco: Esforco;
  potencia: number | null;
}

export interface ArPeriodo {
  inicio: string;
  fim: string;
  minutos: number;
}

export interface ArResumoDia {
  data: string;
  aparelho: string;
  nome: string;
  minutosLigado: number;
  minutosNoMaximo: number;
  minutosComDados: number;
  menorAjustado: number | null;
  maiorAmbiente: number | null;
  kwh: number | null;
}

export interface ArDiaDoAparelho {
  resumo: ArResumoDia;
  noMaximo: ArPeriodo[];
  pontos: ArPonto[];
}

export interface ArDia {
  data: string;
  aparelhos: ArDiaDoAparelho[];
}

export interface ArHoras {
  aparelho: string;
  nome: string;
  percentualLigado: (number | null)[];
}

export interface ArComando {
  aparelho: string;
  acao: 'LIGAR' | 'DESLIGAR' | 'TEMPERATURA' | 'MODO';
  temperatura?: number;
  modo?: string;
}
