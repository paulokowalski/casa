import { PRIORIDADE } from './prioridadeDosAvisos';
import type { InsightDia } from '../types/avisos';

export { avisosGoogle } from './avisos/google';
export { avisosAr } from './avisos/ar';
export { avisosSolar } from './avisos/solar';
export { avisosCarros } from './avisos/carros';
export { avisosFinancas } from './avisos/financas';
export { avisosInternet, avisosServidor } from './avisos/servidor';
export { avisosPassagens, avisosPrecos } from './avisos/monitoramento';
export { avisosCrescimento, type CriancaDoAviso } from './avisos/crescimento';
export { DIAS_AGENDA_A_FRENTE, DIAS_AGENDA_ATRAS, avisosAgenda, compromissosParaTras } from './avisos/agenda';

/** Junta tudo: mais importante primeiro, sem repetir o mesmo id. */
export function ordenarAvisos(listas: InsightDia[][]): InsightDia[] {
  const vistos = new Set<string>();
  return listas
    .flat()
    .filter((a) => (vistos.has(a.id) ? false : (vistos.add(a.id), true)))
    .map((a, i) => ({ a, i }))
    .sort(
      (x, y) => (x.a.prioridade ?? PRIORIDADE.curiosidade) - (y.a.prioridade ?? PRIORIDADE.curiosidade) || x.i - y.i,
    )
    .map(({ a }) => a);
}
