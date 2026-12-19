import type { Curva, PontoCrianca } from '../../types/crescimento';

export interface LinhaDaCurva {
  meses: number;
  p3?: number;
  p15?: number;
  p50?: number;
  p85?: number;
  p97?: number;
  faixa?: [number, number];
  crianca?: number;
  percentil?: number | null;
  data?: string;
}

const DIAS_MES = 30.4375;
const MESES_EM_MESES = 24;
const MESES_NO_ANO = 12;
const DECIMOS = 10;

export function linhasDaCurva(curva: Curva | null): LinhaDaCurva[] {
  if (!curva) return [];
  const referencia: LinhaDaCurva[] = curva.referencia.map((r) => ({
    meses: r.dias / DIAS_MES,
    p3: r.p3,
    p15: r.p15,
    p50: r.p50,
    p85: r.p85,
    p97: r.p97,
    faixa: [r.p15, r.p85],
  }));
  const medidas: LinhaDaCurva[] = curva.pontos.map((p) => ({
    meses: Math.max(0, p.dias) / DIAS_MES,
    crianca: p.valor,
    percentil: p.percentil,
    data: p.data,
  }));
  return [...referencia, ...medidas].sort((a, b) => a.meses - b.meses);
}

export function rotuloDaIdade(meses: number): string {
  if (meses < MESES_EM_MESES) return `${Math.round(meses)}m`;
  return `${Math.round((meses / MESES_NO_ANO) * DECIMOS) / DECIMOS}a`;
}

export function ehLinhaDaCurva(valor: unknown): valor is LinhaDaCurva {
  return typeof valor === 'object' && valor !== null && 'meses' in valor && typeof valor.meses === 'number';
}

export function doMaisNovo(pontos: PontoCrianca[]): PontoCrianca[] {
  return [...pontos].reverse();
}
