// ---- ventilação do servidor (ventoinhas na tomada do Home Assistant) ----

export interface LimiteVentilacao {
  liga: number | null;
  desliga: number | null;
}

export interface LeituraVentilacao {
  /** on, off, unavailable (tomada fora do ar) ou unknown */
  tomada: string;
  precisa: boolean | null;
  automatica: boolean | null;
  soc: number | null;
  /** HD mais quente; 0 = todos em repouso */
  hds: number | null;
  nvme: number | null;
  limiteSoc: LimiteVentilacao | null;
  limiteHds: LimiteVentilacao | null;
  limiteNvme: LimiteVentilacao | null;
}

export interface VentilacaoAgora {
  recebidoEm: string;
  desatualizado: boolean;
  leitura: LeituraVentilacao;
  desde: string | null;
  minutosLigadaHoje: number;
  minutosComDadosHoje: number;
}

export interface VentilacaoResumoDia {
  data: string;
  minutosLigada: number;
  minutosComDados: number;
  vezesLigou: number;
  maxSoc: number | null;
  maxHds: number | null;
  maxNvme: number | null;
}

export interface VentilacaoDia {
  resumo: VentilacaoResumoDia;
  periodos: { inicio: string; fim: string; minutos: number }[];
  pontos: { horario: string; ligada: number | null; soc: number | null; hds: number | null; nvme: number | null }[];
}
