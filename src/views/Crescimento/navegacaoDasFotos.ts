import type { Foto } from '../../types/crescimento';

export interface Ponto {
  x: number;
  y: number;
}

export type Direcao = 'anterior' | 'proxima';

const DESLIZE_MINIMO_PX = 50;
export const MAXIMO_DE_FOTOS_DO_REGISTRO = 30;

export const fotoAnterior = (atual: number) => Math.max(0, atual - 1);

export const proximaFoto = (atual: number, total: number) => Math.min(total - 1, atual + 1);

export function direcaoDoDeslize(inicio: Ponto, fim: Ponto): Direcao | null {
  const horizontal = fim.x - inicio.x;
  const vertical = fim.y - inicio.y;
  if (Math.abs(horizontal) < DESLIZE_MINIMO_PX || Math.abs(horizontal) < Math.abs(vertical)) return null;
  return horizontal < 0 ? 'proxima' : 'anterior';
}

export const tirarFoto = (fotos: Foto[], id: string) => fotos.filter((f) => f.id !== id);

export const usarComoCapa = (fotos: Foto[], capa: Foto) => [...tirarFoto(fotos, capa.id), capa];

export const adicionarSemRepetir = (fotos: Foto[], nova: Foto) =>
  fotos.some((f) => f.id === nova.id) ? fotos : [...fotos, nova];

export function avisoDeFotosDemais(jaTem: number, escolhidas: number): string | null {
  const cabem = MAXIMO_DE_FOTOS_DO_REGISTRO - jaTem;
  if (escolhidas <= cabem) return null;
  const limite = `Cada registro pode ter até ${MAXIMO_DE_FOTOS_DO_REGISTRO} fotos.`;
  return cabem > 0 ? `${limite} Escolha no máximo ${cabem}.` : `${limite} Tire alguma para pôr outra.`;
}
