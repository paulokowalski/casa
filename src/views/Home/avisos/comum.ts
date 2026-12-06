import { dateToISO } from '../../../utils/format';

export const PRIORIDADE = { urgente: 1, oportunidade: 2, acompanhamento: 3, curiosidade: 4 } as const;

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
export const pct = (v: number) => `${Math.round(Math.abs(v) * 100)}%`;
export const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
export const lista = (itens: string[], max = 3) =>
  itens.length <= max ? itens.join(', ') : `${itens.slice(0, max).join(', ')} e mais ${itens.length - max}`;

/** Dias de hoje até a data (ISO, só a parte da data); negativo = passou. */
export function diasAte(iso: string, agora = new Date()): number {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  const [ha, hm, hd] = dateToISO(agora).split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 86_400_000);
}

export const horasDesde = (iso: string, agora = Date.now()) => (agora - new Date(iso).getTime()) / 3_600_000;
