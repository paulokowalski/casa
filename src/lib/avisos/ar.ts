import type { ArAgora, TipoAlerta } from '../../types/arCondicionado';
import type { InsightDia } from '../../types/avisos';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const URGENTE = { tom: 'ruim', prioridade: PRIORIDADE.urgente } as const;
const ACOMPANHAMENTO = { tom: 'info', prioridade: PRIORIDADE.acompanhamento } as const;
const TIPOS_URGENTES: TipoAlerta[] = ['COMPRESSOR_NO_MAXIMO', 'NAO_DESLIGOU'];

export function avisosAr(ar: ArAgora | null): InsightDia[] {
  return (ar?.alertas ?? []).map((a) => ({
    id: `ar-${a.tipo}-${a.aparelho}`,
    ...(TIPOS_URGENTES.includes(a.tipo) ? URGENTE : ACOMPANHAMENTO),
    link: '/ar-condicionado',
    titulo: a.titulo,
    texto: a.detalhe,
  }));
}
