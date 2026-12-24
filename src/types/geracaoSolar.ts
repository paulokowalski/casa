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
