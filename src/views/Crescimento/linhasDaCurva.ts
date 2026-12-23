import type { Curva, Indicador, PontoCrianca, Sexo } from '../../types/crescimento';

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

const QUEM_FICA_ABAIXO: Record<Indicador, { um: Record<Sexo, string>; varios: Record<Sexo, string> }> = {
  PESO: { um: { F: 'pesa menos', M: 'pesa menos' }, varios: { F: 'pesam menos', M: 'pesam menos' } },
  COMPRIMENTO: { um: { F: 'é mais baixa', M: 'é mais baixo' }, varios: { F: 'são mais baixas', M: 'são mais baixos' } },
  PERIMETRO: {
    um: { F: 'tem a cabeça menor', M: 'tem a cabeça menor' },
    varios: { F: 'têm a cabeça menor', M: 'têm a cabeça menor' },
  },
};

const CRIANCAS: Record<Sexo, string> = { F: 'meninas', M: 'meninos' };
const MENOR_PERCENTIL = 1;
const MAIOR_PERCENTIL = 99;

export function fraseDoPercentil(indicador: Indicador, sexo: Sexo, percentil: number | null): string | null {
  if (percentil == null) return null;
  const inicio = `de cada 100 ${CRIANCAS[sexo]} da mesma idade,`;
  const abaixo = QUEM_FICA_ABAIXO[indicador];
  if (percentil < MENOR_PERCENTIL) return `P<1: ${inicio} menos de 1 ${abaixo.um[sexo]}.`;
  if (percentil > MAIOR_PERCENTIL) return `P>99: ${inicio} mais de 99 ${abaixo.varios[sexo]}.`;
  const n = Math.round(percentil);
  return `P${n}: ${inicio} ${n} ${n === 1 ? abaixo.um[sexo] : abaixo.varios[sexo]}.`;
}
