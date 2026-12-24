/**
 * Leitura das respostas da geração solar, usada pela tela Energia e pelo painel do Início (uma regra só: a API manda
 * `value` ou `geracao` no mês, `valor` ou `potencia` nas leituras, e a data como texto ISO ou lista).
 */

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

export type ApiData = string | number[] | undefined;

export interface LeituraPotencia {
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

export interface PotenciaPonto {
  horario: string;
  potencia: number;
}

export interface GeracaoDia {
  dia: number;
  geracao: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Hora e minuto da leitura ("09:05"); vazio se a data não tiver hora. */
export function horarioDe(data: ApiData): string {
  if (Array.isArray(data) && data.length >= 5) return `${pad(Number(data[3]))}:${pad(Number(data[4]))}`;
  if (typeof data === 'string') {
    const p = data.split('T')[1]?.split(':');
    if (p && p.length >= 2) return `${p[0]}:${p[1]}`;
  }
  return '';
}

/** Dia do mês da leitura; null se a data não for reconhecida. */
export function diaDe(data: ApiData): number | null {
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

/** Os 12 meses do ano em kWh (janeiro no índice 0); mês sem leitura fica 0. */
export function geracaoPorMes(dados: unknown): number[] {
  const out = Array.from({ length: 12 }, () => 0);
  const lista: GeracaoMesApi[] = Array.isArray(dados) ? dados : [];
  lista.forEach((i) => {
    const idx = mesDe(i);
    if (idx >= 0 && idx < 12) out[idx] = Number(i.value ?? i.geracao ?? 0) || 0;
  });
  return out;
}

/** Soma das leituras de cada dia do mês (chave = dia). */
export function somaPorDia(valores: unknown): Record<number, number> {
  const porDia: Record<number, number> = {};
  const lista: LeituraPotencia[] = Array.isArray(valores) ? valores : [];
  lista.forEach((i) => {
    const d = diaDe(i.data);
    if (d) porDia[d] = (porDia[d] || 0) + (Number(i.valor ?? i.potencia) || 0);
  });
  return porDia;
}

/** Todos os dias do mês, com 0 nos dias sem leitura. */
export function geracaoDoMesPorDia(valores: unknown, ano: number, mes: number): GeracaoDia[] {
  const porDia = somaPorDia(valores);
  const dias = new Date(ano, mes, 0).getDate();
  return Array.from({ length: dias }, (_, i) => ({ dia: i + 1, geracao: porDia[i + 1] ?? 0 }));
}

/** Curva de potência do dia e o total gerado (kWh) que a API informar. */
export function curvaDoDia(dados: GeracaoDiaApi | null | undefined): { curva: PotenciaPonto[]; kwh: number | null } {
  const p = dados || {};
  const lista = p.valores ?? p.potencias ?? [];
  const curva = lista
    .map((i) => ({ horario: horarioDe(i.data), potencia: Number(i.valor ?? i.potencia ?? 0) || 0 }))
    .filter((i) => i.horario);
  const kwh = p.geracao ?? p.gerado;
  return { curva, kwh: kwh !== undefined && kwh !== null ? Number(kwh) : null };
}

export const minutosDoHorario = (h: string) => {
  const [hh, mm] = h.split(':').map(Number);
  return hh * 60 + mm;
};

/** Pico, média e janela em que os painéis geraram no dia; null sem leituras. */
export function resumoDoDia(pontos: PotenciaPonto[]) {
  const validos = pontos.filter((p) => p.horario);
  if (validos.length === 0) return null;
  const pico = validos.reduce((a, b) => (b.potencia > a.potencia ? b : a));
  const gerando = validos.filter((p) => p.potencia > 0);
  const media = validos.reduce((a, p) => a + p.potencia, 0) / validos.length;
  const inicio = gerando[0]?.horario;
  const fim = gerando[gerando.length - 1]?.horario;
  const duracaoMin = inicio && fim ? minutosDoHorario(fim) - minutosDoHorario(inicio) : 0;
  return { pico, media, inicio, fim, duracaoMin };
}

/** Total, média dos dias com geração, melhor dia do mês e total do ano. */
export function resumoDoMes(dias: GeracaoDia[], meses: { geracao: number }[]) {
  const comGeracao = dias.filter((d) => d.geracao > 0);
  const totalMes = comGeracao.reduce((a, d) => a + d.geracao, 0);
  const melhor = comGeracao.reduce<GeracaoDia | null>((a, d) => (!a || d.geracao > a.geracao ? d : a), null);
  return {
    totalMes,
    media: comGeracao.length ? totalMes / comGeracao.length : null,
    melhor,
    totalAno: meses.reduce((a, m) => a + m.geracao, 0),
    dias: comGeracao.length,
  };
}

export function previsaoDoMes(
  porDia: Record<number, number>,
  diasNoMes: number,
  diaDeHoje: number,
): { mediaDiaria: number | null; previsao: number | null } {
  const acumulado = Object.values(porDia).reduce((a, v) => a + v, 0);
  const completos = Object.keys(porDia)
    .map(Number)
    .filter((d) => d < diaDeHoje && porDia[d] > 0);
  const mediaDiaria = completos.length ? completos.reduce((a, d) => a + porDia[d], 0) / completos.length : null;
  const hojeKwh = porDia[diaDeHoje] || 0;
  const restantes = diasNoMes - diaDeHoje;
  const previsao =
    mediaDiaria !== null ? acumulado - hojeKwh + Math.max(hojeKwh, mediaDiaria) + restantes * mediaDiaria : null;
  return { mediaDiaria, previsao };
}
