export type TipoItemAgenda = 'COMPROMISSO' | 'CONTA' | 'FATURA' | 'CONSULTA' | 'VACINA' | 'MESVERSARIO';
export type AlertaAgenda = 'NENHUM' | 'NA_HORA' | 'UMA_HORA_ANTES' | 'NO_DIA' | 'NA_VESPERA';

export interface ItemAgenda {
  chave: string;
  tipo: TipoItemAgenda;
  data: string;
  hora: string | null;
  titulo: string;
  detalhe: string | null;
  local: string | null;
  valor: number | null;
  concluido: boolean;
  compromissoId: string | null;
  alerta: AlertaAgenda | null;
  link: string;
}

export interface CompromissoInput {
  titulo: string;
  data: string;
  hora: string | null;
  local: string | null;
  observacao: string | null;
  alerta: AlertaAgenda;
}

export interface ConfiguracaoAgenda {
  telegramChatId: string | null;
  diaVencimentoFatura: number | null;
  telegramDisponivel: boolean;
}

export interface ConfiguracaoAgendaInput {
  telegramChatId: string | null;
  diaVencimentoFatura: number | null;
}
