export type Esforco = 'SEM_DADOS' | 'DESLIGADO' | 'BAIXO' | 'MEDIO' | 'MAXIMO';
export type NivelAlerta = 'CRITICO' | 'ATENCAO' | 'AVISO';
export type TipoAlerta =
  'COMPRESSOR_NO_MAXIMO' | 'AJUSTE_BAIXO' | 'SEM_LEITURA' | 'SEM_CONEXAO' | 'NAO_DESLIGOU' | 'LIGADO_DEMAIS';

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
  desdeAntes: boolean;
  minutosLigadoHoje: number;
  minutosNoMaximo: number;
  minutosSemConexao: number;
  potencia: number | null;
  kwhHoje: number | null;
  potenciaNominal: number | null;
  referencia: number | null;
  desligaEm: string | null;
  naoDesligouEm: string | null;
  limiteLigadoHoras: number | null;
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
  minutosSemPotencia: number;
}

export interface ArPonto {
  horario: string;
  ligado: number | null;
  ajustado: number | null;
  ambiente: number | null;
  potencia: number | null;
}

export interface ArPeriodo {
  inicio: string;
  fim: string;
  minutos: number;
}

export interface ArDia {
  data: string;
  aparelhos: {
    resumo: ArResumoDia;
    noMaximo: ArPeriodo[];
    pontos: ArPonto[];
  }[];
}

export interface ArHoras {
  aparelho: string;
  nome: string;
  percentualLigado: (number | null)[];
}

export interface ArComSol {
  aparelho: string;
  kwh: number;
  kwhComSol: number;
}

export interface ArComando {
  aparelho: string;
  acao: 'LIGAR' | 'DESLIGAR' | 'TEMPERATURA' | 'MODO';
  temperatura?: number;
  modo?: string;
}
