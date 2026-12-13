import { PRIORIDADE } from '../../views/Home/avisos/comum';
import type { InsightDia } from '../../views/Home/painel/tipos';

/** O sino só mostra os avisos importantes (urgentes) do Resumo do dia; o resto fica no Início. */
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
