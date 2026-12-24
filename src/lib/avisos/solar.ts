import type { InsightDia } from '../../types/avisos';
import type { SaudeSolar, TipoAlertaSolar } from '../../types/geracaoSolar';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const URGENTE = { tom: 'ruim', prioridade: PRIORIDADE.urgente } as const;
const ACOMPANHAMENTO = { tom: 'info', prioridade: PRIORIDADE.acompanhamento } as const;
const TIPOS_URGENTES: TipoAlertaSolar[] = ['SEM_DADOS', 'SEM_GERACAO'];

export const alertaUrgente = (tipo: TipoAlertaSolar): boolean => TIPOS_URGENTES.includes(tipo);

export function avisosSolar(saude: SaudeSolar | null): InsightDia[] {
  return (saude?.alertas ?? []).map((a) => ({
    id: `solar-${a.tipo}`,
    ...(alertaUrgente(a.tipo) ? URGENTE : ACOMPANHAMENTO),
    link: '/energia',
    titulo: a.titulo,
    texto: a.detalhe,
  }));
}
