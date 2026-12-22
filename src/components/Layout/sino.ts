import { PRIORIDADE } from '../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

export function alertasDoSino(avisos: InsightDia[]): InsightDia[] {
  return avisos.filter((a) => a.prioridade === PRIORIDADE.urgente);
}

/** Número do selo do sino: some sem alertas e para em "9+". */
export function contagemDoSino(n: number): string | null {
  if (n <= 0) return null;
  return n > 9 ? '9+' : String(n);
}

/** Nome do botão para o leitor de tela. */
export function rotuloDoSino(n: number, carregando: boolean): string {
  if (carregando && n === 0) return 'Alertas: carregando';
  if (n === 0) return 'Alertas: nenhum';
  return n === 1 ? 'Alertas: 1 novo' : `Alertas: ${n} novos`;
}

export function outrosAvisosDoSino(avisos: InsightDia[]): InsightDia[] {
  return avisos.filter((a) => a.prioridade === PRIORIDADE.oportunidade || a.prioridade === PRIORIDADE.acompanhamento);
}
