import type { ArAgora } from '../../types/arCondicionado';
import type { InsightDia } from '../../types/avisos';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const URGENTE = { tom: 'ruim', prioridade: PRIORIDADE.urgente } as const;
const ACOMPANHAMENTO = { tom: 'info', prioridade: PRIORIDADE.acompanhamento } as const;

export function avisosAr(ar: ArAgora | null): InsightDia[] {
  return (ar?.alertas ?? []).map((a) => ({
    id: `ar-${a.tipo}-${a.aparelho}`,
    ...(a.tipo === 'COMPRESSOR_NO_MAXIMO' ? URGENTE : ACOMPANHAMENTO),
    link: '/ar-condicionado',
    titulo: `${a.nome}: ${a.titulo}`,
    texto: a.detalhe,
  }));
}
