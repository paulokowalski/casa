import type { ArDia, ArPonto, ArResumoDia } from '../../types/arCondicionado';
import { custoEmReais, horasPorDia, kwhPorDia } from './apoio';
import { datasDoPeriodo, type Periodo } from './filtroDePeriodo';
import { formatCurrency, formatDateBR } from '../../utils/format';

export type Medida = 'horas' | 'kwh';
export type Linha = Record<string, string | number>;

export interface NumeroDoConsumo {
  rotulo: string;
  valor: string;
  detalhe?: string;
}

const HORAS_DO_DIA = 24;
const MINUTOS_POR_HORA = 60;
const WATT_MINUTOS_POR_KWH = 60_000;

const ehDoAparelho = (id: string, aparelho: string) => aparelho === 'todos' || id === aparelho;

export function linhasPorDia(dias: ArResumoDia[], periodo: Periodo, m: Medida, aparelho: string): Linha[] {
  const escolhidos = dias.filter((d) => ehDoAparelho(d.aparelho, aparelho));
  const medidas = m === 'kwh' ? kwhPorDia(escolhidos) : horasPorDia(escolhidos);
  const porData = new Map(medidas.map((linha) => [linha.data, linha]));
  return datasDoPeriodo(periodo).map((data) => porData.get(data) ?? { data, dia: formatDateBR(data).slice(0, 5) });
}

function valorDoMinuto(ponto: ArPonto, m: Medida): number | null {
  if (m === 'kwh') return ponto.potencia === null ? null : ponto.potencia / WATT_MINUTOS_POR_KWH;
  return ponto.ligado === null ? null : ponto.ligado / MINUTOS_POR_HORA;
}

function somaDaHora(pontos: ArPonto[], hora: number, m: Medida): number | null {
  const valores = pontos
    .filter((p) => Number(p.horario.slice(0, 2)) === hora)
    .map((p) => valorDoMinuto(p, m))
    .filter((v) => v !== null);
  return valores.length === 0 ? null : Math.round(valores.reduce((soma, v) => soma + v, 0) * 1000) / 1000;
}

export function linhasPorHora(dia: ArDia, m: Medida, aparelho: string): Linha[] {
  const escolhidos = dia.aparelhos.filter((a) => ehDoAparelho(a.resumo.aparelho, aparelho));
  return Array.from({ length: HORAS_DO_DIA }, (_, hora) => {
    const porAparelho = escolhidos
      .map((a): [string, number | null] => [a.resumo.aparelho, somaDaHora(a.pontos, hora, m)])
      .filter((par): par is [string, number] => par[1] !== null);
    return { hora: `${hora}h`, ...Object.fromEntries(porAparelho) };
  });
}

/** Total, média (só das linhas com valor) e a parte de cada ar, do que mais pesa ao que menos pesa. */
export function resumoDasLinhas(linhas: Linha[], nomes: [string, string][]) {
  const porAr = nomes
    .map(([aparelho, nome]) => {
      const valores = linhas.map((l) => l[aparelho]).filter((v): v is number => typeof v === 'number');
      return { aparelho, nome, valor: valores.length === 0 ? null : valores.reduce((s, v) => s + v, 0) };
    })
    .filter((a): a is { aparelho: string; nome: string; valor: number } => a.valor !== null);
  if (porAr.length === 0) return { total: null, media: null, partes: [] };
  const total = Math.round(porAr.reduce((s, a) => s + a.valor, 0) * 100) / 100;
  const comValor = linhas.filter((l) => nomes.some(([id]) => typeof l[id] === 'number')).length;
  return {
    total,
    media: Math.round((total / comValor) * 100) / 100,
    partes: porAr
      .map((a) => ({
        ...a,
        valor: Math.round(a.valor * 100) / 100,
        percentual: total === 0 ? 0 : Math.round((a.valor / total) * 100),
      }))
      .sort((x, y) => y.valor - x.valor),
  };
}

export type ResumoDoConsumo = ReturnType<typeof resumoDasLinhas>;

export const comTotal = (linhas: Linha[], nomes: [string, string][]): Linha[] =>
  linhas.map((linha) => {
    const { total } = resumoDasLinhas([linha], nomes);
    return total === null ? linha : { ...linha, total };
  });

/** Consumo em kWh; o ar escolhido (ou todos) sem nenhum kWh medido mostra o uso em horas. */
export const medidaDoAparelho = (dias: ArResumoDia[], aparelho: string): Medida =>
  dias.some((d) => d.kwh !== null && ehDoAparelho(d.aparelho, aparelho)) ? 'kwh' : 'horas';

const legivel = (v: number, m: Medida) => `${v.toLocaleString('pt-BR')} ${m === 'kwh' ? 'kWh' : 'h'}`;

const custo = (kwh: number, tarifa: number) => formatCurrency(custoEmReais(kwh, tarifa) ?? 0);

export const textoDoValor = (v: number, m: Medida, tarifa: number) =>
  m === 'kwh' ? `${legivel(v, m)} · ${custo(v, tarifa)}` : legivel(v, m);

export function numerosDoConsumo(r: ResumoDoConsumo, m: Medida, periodo: string, tarifa: number): NumeroDoConsumo[] {
  if (r.total === null) return [];
  const somaVariosAres = r.partes.length > 1;
  const total = {
    rotulo: `${m === 'kwh' ? 'Consumo' : 'Uso'} · ${periodo}`,
    valor: legivel(r.total, m),
    detalhe: somaVariosAres ? `soma de ${r.partes.length} ares` : undefined,
  };
  if (m === 'kwh') return [total, { rotulo: 'Custo', valor: custo(r.total, tarifa) }];
  return somaVariosAres ? [total, { rotulo: 'Mais usado', valor: r.partes[0].nome }] : [total];
}

export const numeroDaMedia = (media: number, m: Medida, tarifa: number): NumeroDoConsumo => ({
  rotulo: 'Média por dia',
  valor: legivel(media, m),
  detalhe: m === 'kwh' ? custo(media, tarifa) : undefined,
});

export function numeroDaMaiorHora(barras: Linha[], m: Medida): NumeroDoConsumo {
  const maior = Math.max(0, ...barras.map((b) => Number(b.total ?? 0)));
  const barra = barras.find((b) => maior > 0 && b.total === maior);
  if (!barra) return { rotulo: 'Maior hora', valor: '—' };
  return { rotulo: 'Maior hora', valor: String(barra.hora), detalhe: legivel(maior, m) };
}
