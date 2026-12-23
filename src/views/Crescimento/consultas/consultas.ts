import { asHoras, diaMes } from '../../../lib/avisos/comum';
import { dataCurta } from '../formato';
import type { ConsultaInput, ConsultaMarcada } from '../../../types/crescimento';

const TAMANHO_DA_HORA = 'HH:mm'.length;

export interface FormDaConsulta {
  data: string;
  hora: string;
  profissional: string;
}

export type AcaoDaConsulta =
  { tipo: 'marcar' } | { tipo: 'remarcar' | 'registrar' | 'desmarcar' | 'naoAconteceu'; consulta: ConsultaMarcada };

export const separarConsultas = (abertas: ConsultaMarcada[]) => ({
  passadas: abertas.filter((c) => c.dias < 0),
  proximas: abertas.filter((c) => c.dias >= 0),
});

export const textoDaConsulta = (c: ConsultaMarcada): string =>
  [`${dataCurta(c.data)}${asHoras(c.hora)}`, c.profissional].filter(Boolean).join(' · ');

export const perguntaDaPassada = (c: ConsultaMarcada): string => `A consulta de ${diaMes(c.data)} aconteceu?`;

export const formDaConsulta = (c: ConsultaMarcada | null): FormDaConsulta => ({
  data: c && c.dias >= 0 ? c.data : '',
  hora: c?.hora?.slice(0, TAMANHO_DA_HORA) ?? '',
  profissional: c?.profissional ?? '',
});

export const podeSalvarConsulta = (form: FormDaConsulta, hoje: string): boolean => form.data >= hoje;

export const corpoDaConsulta = (form: FormDaConsulta): ConsultaInput => ({
  data: form.data,
  hora: form.hora || null,
  profissional: form.profissional.trim() || null,
});

const distancia = (a: string, b: string): number => Math.abs(Date.parse(a) - Date.parse(b));

export function marcadaMaisPerto(abertas: ConsultaMarcada[], data: string): ConsultaMarcada | null {
  if (!data) return null;
  return [...abertas].sort((a, b) => distancia(a.data, data) - distancia(b.data, data))[0] ?? null;
}
