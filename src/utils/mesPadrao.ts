/** Mês que as telas de finanças e cartão abrem: o seguinte ao atual (em dezembro/2026, janeiro/2027). */
export function mesPadrao(hoje: Date = new Date()): { ano: number; mes: number } {
  const seguinte = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
  return { ano: seguinte.getFullYear(), mes: seguinte.getMonth() + 1 };
}
