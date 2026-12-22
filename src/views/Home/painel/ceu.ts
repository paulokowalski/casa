import { minutosDoHorario } from '../../../lib/energia';
import type { SolarHoje } from './tipos';

const AMANHECER = 5 * 60 + 30;
const ANOITECER = 19 * 60;
const JANELA_PADRAO = { inicio: 5 * 60, fim: 19 * 60 };

export const HORAS_DO_EIXO = [6, 8, 10, 12, 14, 16, 18].map((h) => h * 60);

export type PontoDoCeu = SolarHoje['curva'][number] & { minutos: number };

export const ehNoite = (minutosDoDia: number) => minutosDoDia < AMANHECER || minutosDoDia >= ANOITECER;

export const curvaDoCeu = (curva: SolarHoje['curva']): PontoDoCeu[] =>
  curva.map((p) => ({ ...p, minutos: minutosDoHorario(p.horario) }));

export function janelaDoCeu(pontos: PontoDoCeu[]): [number, number] {
  const minutos = pontos.map((p) => p.minutos);
  return [Math.min(JANELA_PADRAO.inicio, ...minutos), Math.max(JANELA_PADRAO.fim, ...minutos)];
}

export const solNaCurva = (pontos: PontoDoCeu[], minutosDoDia: number): PontoDoCeu | null =>
  ehNoite(minutosDoDia) ? null : (pontos.at(-1) ?? null);

export const horaDoEixo = (minutosDoDia: number) => `${Math.floor(minutosDoDia / 60)}h`;
