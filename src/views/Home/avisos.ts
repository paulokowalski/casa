import type { InsightDia } from './useDashboardData';
import { PRIORIDADE } from './avisos/comum';

/**
 * Avisos do Resumo do dia vindos dos outros módulos. Regras para não repetir a tela inicial:
 * - totais do mês, fatura e sobra ficam no quadro "Minhas finanças" (aqui só vencimentos e dicas);
 * - "informe sua renda" e "sobra abaixo de 20%" já aparecem no cartão Sobra do quadro;
 * - dólar, FIPE e economia solar já têm cartões próprios.
 */

export { PRIORIDADE } from './avisos/comum';
export { avisosFinancas } from './avisos/financas';
export { avisosInternet, avisosServidor } from './avisos/servidor';
export { avisosPassagens, avisosPrecos } from './avisos/monitoramento';
export { avisosCrescimento, type CriancaDoAviso } from './avisos/crescimento';
export { DIAS_AGENDA_A_FRENTE, DIAS_AGENDA_ATRAS, avisosAgenda } from './avisos/agenda';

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
