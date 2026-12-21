import type { ArResumoDia } from '../../types/arCondicionado';
import { custoEmReais, DIAS_NO_GRAFICO, diaVizinho, horasPorDia, kwhPorDia } from './apoio';
import { formatCurrency } from '../../utils/format';

export type Medida = 'horas' | 'kwh';
type Linha = Record<string, string | number>;

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ANOS_NO_MAXIMO = 10;
// cada leitura soma o ano inteiro; não precisa repetir a cada 5 minutos
export const ATUALIZAR_ANOS_MS = 30 * 60_000;

const valor = (d: ArResumoDia, m: Medida) => (m === 'horas' ? d.minutosLigado / 60 : d.kwh);
const arredondar = (v: number, m: Medida) => (m === 'horas' ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);

/** Soma a medida de cada ar nas linhas já criadas, pela chave tirada da data. */
function somar(
  dias: ArResumoDia[],
  m: Medida,
  chave: (data: string) => string,
  linhas: Map<string, Linha>,
  criar: boolean,
) {
  for (const d of dias) {
    const v = valor(d, m);
    const k = chave(d.data);
    if (v === null || (!criar && !linhas.has(k))) continue;
    const linha = linhas.get(k) ?? {};
    linha[d.aparelho] = (Number(linha[d.aparelho]) || 0) + v;
    linhas.set(k, linha);
  }
  for (const linha of linhas.values())
    for (const [k, v] of Object.entries(linha)) if (typeof v === 'number') linha[k] = arredondar(v, m);
  return linhas;
}

/** Os 12 meses que terminam em ultimoMes (AAAA-MM), um por linha, com a soma de cada ar. */
export function porMes(dias: ArResumoDia[], ultimoMes: string, m: Medida): Linha[] {
  const fim = Number(ultimoMes.slice(0, 4)) * 12 + Number(ultimoMes.slice(5, 7)) - 1;
  const linhas = new Map<string, Linha>();
  for (let i = fim - 11; i <= fim; i++) {
    const ano = Math.floor(i / 12);
    linhas.set(`${ano}-${String((i % 12) + 1).padStart(2, '0')}`, { mes: `${MESES[i % 12]}/${String(ano).slice(2)}` });
  }
  return [...somar(dias, m, (data) => data.slice(0, 7), linhas, false).values()];
}

/** Um ano por linha, do mais antigo ao mais novo, só os anos com medida. */
export function porAno(dias: ArResumoDia[], m: Medida): Linha[] {
  const linhas = somar(dias, m, (data) => data.slice(0, 4), new Map(), true);
  return [...linhas].sort(([a], [b]) => a.localeCompare(b)).map(([ano, l]) => ({ ano, ...l }));
}

/** Lê ano a ano (a API aceita até 366 dias por vez), do atual para trás, até um ano anterior sem leitura. */
export async function historicoDosAnos(ler: (de: string, ate: string) => Promise<ArResumoDia[]>, anoAtual: number) {
  const dias: ArResumoDia[] = [];
  for (let ano = anoAtual; ano > anoAtual - ANOS_NO_MAXIMO; ano--) {
    const doAno = await ler(`${ano}-01-01`, `${ano}-12-31`);
    // o ano atual pode estar vazio logo depois da virada; o anterior ainda vale
    if (doAno.length === 0 && ano < anoAtual) break;
    dias.push(...doAno);
  }
  return dias;
}

export type Periodo = 'dia' | 'mes' | 'ano';

const doAparelho = (dias: ArResumoDia[], aparelho: string) =>
  aparelho === 'todos' ? dias : dias.filter((d) => d.aparelho === aparelho);

/** Linhas do gráfico da escolha: por dia, nos 12 meses até mesAtual (AAAA-MM) ou por ano; aparelho 'todos' soma os ares. */
export function linhasDoPeriodo(
  dias: ArResumoDia[],
  p: Periodo,
  m: Medida,
  aparelho: string,
  mesAtual: string,
): Linha[] {
  const escolhidos = doAparelho(dias, aparelho);
  if (p === 'mes') return porMes(escolhidos, mesAtual, m);
  if (p === 'ano') return porAno(escolhidos, m);
  return m === 'kwh' ? kwhPorDia(escolhidos) : horasPorDia(escolhidos);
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

/** Consumo em kWh; o ar escolhido (ou todos) sem nenhum kWh medido mostra o uso em horas. */
export const medidaDoAparelho = (dias: ArResumoDia[], aparelho: string): Medida =>
  dias.some((d) => d.kwh !== null && (aparelho === 'todos' || d.aparelho === aparelho)) ? 'kwh' : 'horas';
const TEXTO_DO_PERIODO: Record<Periodo, { periodo: string; unidade: string }> = {
  dia: { periodo: `últimos ${DIAS_NO_GRAFICO} dias`, unidade: 'dia' },
  mes: { periodo: 'últimos 12 meses', unidade: 'mês' },
  ano: { periodo: 'todos os anos', unidade: 'ano' },
};

const legivel = (v: number, m: Medida) => `${v.toLocaleString('pt-BR')} ${m === 'kwh' ? 'kWh' : 'h'}`;

export const textoDoValor = (v: number, m: Medida, tarifa: number) =>
  m === 'kwh' ? `${legivel(v, m)} · ${formatCurrency(custoEmReais(v, tarifa) ?? 0)}` : legivel(v, m);

export function numerosDoConsumo(r: ReturnType<typeof resumoDasLinhas>, m: Medida, p: Periodo, tarifa: number) {
  if (r.total === null || r.media === null) return [];
  const t = TEXTO_DO_PERIODO[p];
  return [
    { rotulo: `${m === 'kwh' ? 'Consumo' : 'Uso'} · ${t.periodo}`, valor: legivel(r.total, m) },
    ...(m === 'kwh'
      ? [{ rotulo: 'Custo', valor: formatCurrency(custoEmReais(r.total, tarifa) ?? 0) }]
      : r.partes.length > 1
        ? [{ rotulo: 'Mais usado', valor: r.partes[0].nome }]
        : []),
    { rotulo: `Média por ${t.unidade}`, valor: legivel(r.media, m) },
  ];
}

export const desdeODia = (dias: ArResumoDia[], inicio: string) => dias.filter((d) => d.data >= inicio);

function segundaDaSemana(data: string): string {
  const diaDaSemana = new Date(`${data}T12:00:00`).getDay();
  return diaVizinho(data, -((diaDaSemana + 6) % 7));
}

function kwhMedido(dias: ArResumoDia[]): number | null {
  const medidos = dias.map((d) => d.kwh).filter((kwh) => kwh !== null);
  return medidos.length === 0
    ? null
    : arredondar(
        medidos.reduce((soma, kwh) => soma + kwh, 0),
        'kwh',
      );
}

export function consumoRecente(dias: ArResumoDia[], aparelho: string, hoje: string) {
  const escolhidos = doAparelho(dias, aparelho);
  return [
    { rotulo: 'Hoje', kwh: kwhMedido(desdeODia(escolhidos, hoje)) },
    { rotulo: 'Esta semana', kwh: kwhMedido(desdeODia(escolhidos, segundaDaSemana(hoje))) },
    { rotulo: 'Este mês', kwh: kwhMedido(desdeODia(escolhidos, `${hoje.slice(0, 7)}-01`)) },
  ];
}

export const comTotal = (linhas: Linha[], nomes: [string, string][]): Linha[] =>
  linhas.map((linha) => {
    const { total } = resumoDasLinhas([linha], nomes);
    return total === null ? linha : { ...linha, total };
  });
