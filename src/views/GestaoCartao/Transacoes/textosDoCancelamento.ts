import { rotuloMesLongo } from '../../../lib/financas/parcelas';
import { formatCurrency } from '../../../utils/format';

const PORCENTO = 100;

export function pagasPermitidas(pagas: number, totalOriginal: number): number {
  return Math.min(totalOriginal - 1, Math.max(1, pagas));
}

export function textoDasParcelas(quantidade: number, valorParcela: number, total: number): string {
  return `${quantidade}x ${formatCurrency(valorParcela, true)} = ${formatCurrency(total, true)}`;
}

export function textoDasRemovidas(primeira: number | null, pagas: number, totalOriginal: number): string {
  const removidas = totalOriginal - pagas;
  if (primeira === null || removidas <= 0) return String(removidas);
  return `${removidas} (${rotuloMesLongo(primeira + pagas)} → ${rotuloMesLongo(primeira + totalOriginal - 1)})`;
}

export function custoReal(valorPago: number, comEstorno: boolean, valorEstorno: number): number {
  return valorPago - (comEstorno ? valorEstorno : 0);
}

export function textoDosMesesLivres(removidas: number): string {
  return `Deixa de sair nos próximos ${removidas} ${removidas === 1 ? 'mês' : 'meses'}`;
}

export function parteMantida(pagas: number, totalOriginal: number): string {
  return `${(pagas / totalOriginal) * PORCENTO}%`;
}
