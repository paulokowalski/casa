import type { EstadoGoogle } from '../../types/agenda';
import type { InsightDia } from '../../types/avisos';
import { formatDateTimeBR } from '../../utils/format';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const LIMITE_SEM_SINCRONIZAR_MS = 3 * 60 * 60_000;

export const GOOGLE_PARADO = 'Google Agenda parado';

export function problemaDoGoogle(estado: EstadoGoogle | null, agora: Date): string | null {
  if (!estado?.disponivel || !estado.conectado) return null;
  const { sincronizadoEm, erro } = estado;
  if (sincronizadoEm === null) return erro && `Ainda não sincronizou. ${erro}`;
  if (agora.getTime() - new Date(sincronizadoEm).getTime() <= LIMITE_SEM_SINCRONIZAR_MS) return null;
  const desde = `Sem sincronizar desde ${formatDateTimeBR(sincronizadoEm)}.`;
  return erro ? `${desde} ${erro}` : desde;
}

export function avisosGoogle(estado: EstadoGoogle | null, agora = new Date()): InsightDia[] {
  const problema = problemaDoGoogle(estado, agora);
  if (problema === null) return [];
  return [
    {
      id: 'agenda-google-parado',
      tom: 'ruim',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/agenda',
      titulo: GOOGLE_PARADO,
      texto: problema,
    },
  ];
}
