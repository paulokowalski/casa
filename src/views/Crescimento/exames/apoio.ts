import type { Exame } from '../../../types/crescimento';
export const ACEITOS = 'application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png';
export const LIMITE = 25 * 1024 * 1024;

export function tamanho(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

/** "hemograma_completo.pdf" → "hemograma completo" (sugestão de nome do exame). */
export function nomeSugerido(arquivo: File): string {
  return arquivo.name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 120);
}

export type Edicao = { exame: Exame | null; arquivo: File | null };
