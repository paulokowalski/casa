import { bytes, pct } from './formatos';

interface SerieDoDisco {
  nome: string;
  pontos: { horario: string; temperatura: number | null }[];
}

type LinhaDoGrafico = Record<string, string | number | null>;

interface DiaComPico {
  data: string;
  resumo: { discoTemperaturaMax: number | null; hdTemperaturaMax: number | null };
}

export function temperaturasDosDiscos(discos: SerieDoDisco[]): LinhaDoGrafico[] {
  const linhas = new Map<string, LinhaDoGrafico>();
  discos.forEach((disco, i) =>
    disco.pontos.forEach((ponto) => {
      const linha = linhas.get(ponto.horario) ?? { horario: ponto.horario };
      linhas.set(ponto.horario, { ...linha, [`d${i}`]: ponto.temperatura });
    }),
  );
  return [...linhas.values()].sort((a, b) => String(a.horario).localeCompare(String(b.horario)));
}

export function comNpu<P extends { horario: string }>(
  serie: P[],
  serieHost: { horario: string; npu: number | null }[],
): (P & { npu: number | null })[] {
  const npuPorHorario = new Map(serieHost.map((ponto) => [ponto.horario, ponto.npu]));
  return serie.map((ponto) => ({ ...ponto, npu: npuPorHorario.get(ponto.horario) ?? null }));
}

const diaEMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

export function picosDeTemperatura(dias: DiaComPico[]): { horario: string; pico: number | null; hds: number | null }[] {
  return dias
    .filter((dia) => dia.resumo.discoTemperaturaMax !== null)
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((dia) => ({
      horario: diaEMes(dia.data),
      pico: dia.resumo.discoTemperaturaMax,
      hds: dia.resumo.hdTemperaturaMax,
    }));
}

export const textoDeMinutos = (minutos: number) => (minutos === 0 ? 'nenhum minuto' : `${minutos} min`);

export const textoDeHoras = (horas: number | null) => (horas === null ? '—' : `${horas.toLocaleString('pt-BR')} h`);

export function textoDaCpuLimitada(minutos: number | null, limiteMinimo: number | null): string {
  if (minutos === null) return '—';
  if (minutos === 0) return 'nunca';
  return `${minutos} min (até ${pct(limiteMinimo, 0)})`;
}

export const eixoDePct = (valor: number) => `${valor}%`;
export const eixoDeMs = (valor: number) => `${valor}ms`;
export const eixoDeGraus = (valor: number) => `${valor}°`;
export const eixoDeTaxa = (valor: number) => bytes(valor, 0).replace(' ', '');
