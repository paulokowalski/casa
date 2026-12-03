export type TipoItemAgenda =
  'COMPROMISSO' | 'CONTA' | 'FATURA' | 'CONSULTA' | 'VACINA' | 'MESVERSARIO' | 'GOOGLE' | 'FERIADO';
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
  /** Último dia, quando o item dura vários dias (data é o primeiro). */
  dataFim: string | null;
}

export interface CompromissoInput {
  titulo: string;
  data: string;
  hora: string | null;
  local: string | null;
  observacao: string | null;
  alerta: AlertaAgenda;
  /** Último dia de um período (férias); null = um dia só. */
  dataFim: string | null;
}

export interface ConfiguracaoAgenda {
  telegramChatId: string | null;
  telegramDisponivel: boolean;
}

export interface ConfiguracaoAgendaInput {
  telegramChatId: string | null;
}

export interface EstadoGoogle {
  disponivel: boolean;
  conectado: boolean;
  email: string | null;
  sincronizadoEm: string | null;
  erro: string | null;
}
