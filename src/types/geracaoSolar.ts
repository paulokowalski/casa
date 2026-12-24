export type TipoAlertaSolar = 'SEM_DADOS' | 'SEM_GERACAO' | 'RENDENDO_POUCO' | 'MEDIDORES_DISCORDAM';

export type SituacaoSolar = 'OK' | 'ATENCAO' | 'PROBLEMA';

export interface AlertaSolar {
  tipo: TipoAlertaSolar;
  titulo: string;
  detalhe: string;
}

export interface SaudeSolar {
  situacao: SituacaoSolar;
  alertas: AlertaSolar[];
  ultimaLeitura: string | null;
}

export interface SistemaSolar {
  custo: number | null;
  instaladoEm: string | null;
}

export interface RetornoSolar {
  tarifa: number | null;
  kwhDoMes: number;
  kwhDoAno: number;
  kwhDesdeAInstalacao: number;
  kwhDoMesNoAnoPassado: number | null;
  desde: string | null;
  economiaDoMes: number | null;
  economiaDoAno: number | null;
  economiaDesdeAInstalacao: number | null;
  custo: number | null;
  devolvido: number | null;
  mesesParaPagar: number | null;
}
