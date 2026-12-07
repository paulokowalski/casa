import type { Hoje, SolarAno, SolarHoje, SolarMes } from './tipos';

const MESES_EN = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

export const pad = (n: number) => String(n).padStart(2, '0');

type ApiData = string | number[] | undefined;

interface LeituraPotencia {
  valor?: number;
  potencia?: number;
  data: ApiData;
}

export interface GeracaoDiaApi {
  valores?: LeituraPotencia[];
  potencias?: LeituraPotencia[];
  geracao?: number;
  gerado?: number;
}

export interface GeracaoMesApi {
  month?: string | number;
  value?: number;
  geracao?: number;
}

/** A API manda a data como texto ISO ou como lista [ano, mês, dia, hora, minuto]. */
function horarioDe(data: ApiData): string {
  if (Array.isArray(data) && data.length >= 5) return `${pad(Number(data[3]))}:${pad(Number(data[4]))}`;
  if (typeof data === 'string') {
    const p = data.split('T')[1]?.split(':');
    if (p && p.length >= 2) return `${p[0]}:${p[1]}`;
  }
  return '';
}

function diaDe(data: ApiData): number | null {
  if (Array.isArray(data) && data.length >= 3) return Number(data[2]);
  if (typeof data === 'string') {
    const p = data.split('T')[0].split('-');
    if (p.length === 3) return Number(p[2]);
  }
  return null;
}

function mesDe(item: GeracaoMesApi): number {
  if (typeof item?.month === 'string') return MESES_EN.indexOf(item.month.toUpperCase());
  if (typeof item?.month === 'number') return item.month - 1;
  return -1;
}

export function serieAnual(lista: GeracaoMesApi[]): number[] {
  const out = Array.from({ length: 12 }, () => 0);
  (Array.isArray(lista) ? lista : []).forEach((i) => {
    const idx = mesDe(i);
    if (idx >= 0) out[idx] = Number(i.value ?? i.geracao ?? 0) || 0;
  });
  return out;
}

export function montarSolarHoje(dados: GeracaoDiaApi | null | undefined): SolarHoje {
  const p = dados || {};
  const lista = p.valores ?? p.potencias ?? [];
  const curva = lista
    .map((i) => ({ horario: horarioDe(i.data), potencia: Number(i.valor ?? i.potencia ?? 0) || 0 }))
    .filter((i) => i.horario);
  const pico = curva.reduce<SolarHoje['pico']>((max, c) => (!max || c.potencia > max.potencia ? c : max), null);
  const kwhBruto = p.geracao ?? p.gerado;
  return {
    kwh: kwhBruto !== undefined && kwhBruto !== null ? Number(kwhBruto) : null,
    curva,
    pico: pico && pico.potencia > 0 ? pico : null,
    agora: curva.length ? curva[curva.length - 1] : null,
  };
}

/**
 * Soma as leituras por dia. A média usa só os dias completos (antes de hoje) e a previsão do mês soma o que já foi
 * gerado, hoje pelo maior entre o gerado e a média, e a média em cada dia que falta.
 */
export function montarSolarMes(valores: unknown, hoje: Hoje): SolarMes {
  const lista: LeituraPotencia[] = Array.isArray(valores) ? valores : [];
  const porDia: Record<number, number> = {};
  lista.forEach((i) => {
    const d = diaDe(i.data);
    if (d) porDia[d] = (porDia[d] || 0) + (Number(i.valor) || 0);
  });
  const diasNoMes = new Date(hoje.ano, hoje.mes, 0).getDate();
  const acumulado = Object.keys(porDia).reduce((a, k) => a + porDia[Number(k)], 0);
  const completos = Object.keys(porDia)
    .map(Number)
    .filter((d) => d < hoje.dia && porDia[d] > 0);
  const mediaDiaria = completos.length ? completos.reduce((a, d) => a + porDia[d], 0) / completos.length : null;
  const hojeKwh = porDia[hoje.dia] || 0;
  const restantes = diasNoMes - hoje.dia;
  const previsao =
    mediaDiaria !== null ? acumulado - hojeKwh + Math.max(hojeKwh, mediaDiaria) + restantes * mediaDiaria : null;
  return { porDia, acumulado, mediaDiaria, previsao, diasNoMes };
}

/** Ano atual contra o anterior; o acumulado do ano compara só os meses já fechados. */
export function montarSolarAno(atualBruto: GeracaoMesApi[], anteriorBruto: GeracaoMesApi[], hoje: Hoje): SolarAno {
  const atual = serieAnual(atualBruto);
  const anterior = serieAnual(anteriorBruto || []);
  const mesesCompletos = hoje.mes - 1;
  const ytdAtual = atual.slice(0, mesesCompletos).reduce((a, b) => a + b, 0);
  const ytdAnterior = anterior.slice(0, mesesCompletos).reduce((a, b) => a + b, 0);
  let melhorMes: SolarAno['melhorMes'] = null;
  atual.forEach((v, i) => {
    if (v > 0 && (!melhorMes || v > melhorMes.valor)) melhorMes = { idx: i, valor: v };
  });
  return { atual, anterior, ytdAtual, ytdAnterior, melhorMes };
}
