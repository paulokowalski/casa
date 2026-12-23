import type { ArComSol, ArResumoDia } from '../../types/arCondicionado';
import { formatCurrency, formatDateBR } from '../../utils/format';
import { custoEmReais, diaVizinho } from './apoio';
import { faltaDoDia, MINUTOS_DO_DIA } from './faltaDeMedicao';
import {
  datasDoPeriodo,
  ehMes,
  MAXIMO_DE_DIAS,
  mesAte,
  type Periodo,
  periodoAnterior,
  quantosDias,
  textoDoPeriodo,
  ultimoDiaDoMes,
} from './filtroDePeriodo';
import { numeroDaMedia, type NumeroDoConsumo } from './periodos';

const MAIOR_FALTA_DO_DIA_COMPLETO = 120;
const DIAS_DA_MEDIA_RECENTE = 7;
const MENOS_DIAS_COMPLETOS = 3;
const VARIACAO_PARECIDA = 5;

interface DiaCompleto {
  data: string;
  kwh: number;
}

interface ArQueMede {
  primeiraMedicao: string;
  porData: Map<string, ArResumoDia>;
}

export interface Previsao {
  kwh: number;
  desde: string | null;
}

const soma = (valores: number[]) => valores.reduce((total, v) => total + v, 0);

const duasCasas = (v: number) => Math.round(v * 100) / 100;

const media = (dias: DiaCompleto[]) => soma(dias.map((d) => d.kwh)) / dias.length;

const primeiraMedicao = (dias: ArResumoDia[]): string | undefined =>
  dias
    .filter((d) => d.kwh !== null)
    .map((d) => d.data)
    .sort()[0];

const separadosPorAr = (dias: ArResumoDia[]): ArResumoDia[][] =>
  [...new Set(dias.map((d) => d.aparelho))].map((aparelho) => dias.filter((d) => d.aparelho === aparelho));

const aresQueMedem = (dias: ArResumoDia[]): ArQueMede[] =>
  separadosPorAr(dias).flatMap((doAr) => {
    const primeira = primeiraMedicao(doAr);
    return primeira ? [{ primeiraMedicao: primeira, porData: new Map(doAr.map((d) => [d.data, d])) }] : [];
  });

export function diasCompletos(dias: ArResumoDia[], periodo: Periodo, hoje: string): DiaCompleto[] {
  const ares = aresQueMedem(dias);
  return datasDoPeriodo(periodo)
    .filter((data) => data < hoje)
    .flatMap((data) => {
      const medindo = ares.filter((ar) => ar.primeiraMedicao <= data).map((ar) => ar.porData.get(data));
      const completo =
        medindo.length > 0 && medindo.every((d) => faltaDoDia(d, MINUTOS_DO_DIA) <= MAIOR_FALTA_DO_DIA_COMPLETO);
      return completo ? [{ data, kwh: soma(medindo.map((d) => d?.kwh ?? 0)) }] : [];
    });
}

export function mediaDosDiasCompletos(dias: ArResumoDia[], periodo: Periodo, hoje: string): number | null {
  const completos = diasCompletos(dias, periodo, hoje);
  return completos.length === 0 ? null : duasCasas(media(completos));
}

export function previsaoDoMes(dias: ArResumoDia[], hoje: string): Previsao | null {
  const ontem = diaVizinho(hoje, -1);
  const recentes = diasCompletos(dias, { de: diaVizinho(hoje, -DIAS_DA_MEDIA_RECENTE), ate: ontem }, hoje);
  if (recentes.length < MENOS_DIAS_COMPLETOS) return null;
  const mediaRecente = media(recentes);
  const { de: primeiroDia } = mesAte(hoje);
  const medido = (dataServe: (data: string) => boolean) =>
    soma(dias.filter((d) => dataServe(d.data)).map((d) => d.kwh ?? 0));
  const ateOntem = medido((data) => data >= primeiroDia && data < hoje);
  const deHoje = Math.max(
    medido((data) => data === hoje),
    mediaRecente,
  );
  const diasDepoisDeHoje = quantosDias({ de: hoje, ate: ultimoDiaDoMes(hoje) }) - 1;
  const primeira = primeiraMedicao(dias) ?? primeiroDia;
  return {
    kwh: duasCasas(ateOntem + deHoje + mediaRecente * diasDepoisDeHoje),
    desde: primeira > primeiroDia ? primeira : null,
  };
}

export function numeroDaPrevisao(previsao: Previsao | null, tarifa: number): NumeroDoConsumo {
  const rotulo = 'Previsão do mês';
  if (!previsao) return { rotulo, valor: '—', detalhe: `a partir de ${MENOS_DIAS_COMPLETOS} dias medidos` };
  const kwh = Math.round(previsao.kwh);
  const custo = formatCurrency(custoEmReais(kwh, tarifa) ?? 0);
  const desde = previsao.desde && `medição desde ${formatDateBR(previsao.desde).slice(0, 5)}`;
  return {
    rotulo,
    valor: `${kwh.toLocaleString('pt-BR')} kWh`,
    detalhe: [custo, desde].filter(Boolean).join(' · '),
  };
}

function mediaComparavel(doAr: ArResumoDia[], periodo: Periodo, hoje: string): number | null {
  const completos = diasCompletos(doAr, periodo, hoje);
  const diasFechados = datasDoPeriodo(periodo).filter((data) => data < hoje).length;
  return completos.length < Math.min(MENOS_DIAS_COMPLETOS, diasFechados) || completos.length === 0
    ? null
    : media(completos);
}

const nomeDoMes = ({ de }: Periodo) =>
  new Date(Number(de.slice(0, 4)), Number(de.slice(5, 7)) - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });

export function comparacaoDaMedia(dias: ArResumoDia[], periodo: Periodo, hoje: string): string | null {
  const anterior = periodoAnterior(periodo, hoje);
  if (!anterior) return null;
  const pares = separadosPorAr(dias).flatMap((doAr) => {
    const antes = mediaComparavel(doAr, anterior, hoje);
    const agora = mediaComparavel(doAr, periodo, hoje);
    return antes === null || agora === null ? [] : [{ antes, agora }];
  });
  const antes = soma(pares.map((p) => p.antes));
  if (antes === 0) return null;
  const variacao = Math.round((soma(pares.map((p) => p.agora)) / antes - 1) * 100);
  const comparaMes = ehMes(periodo, hoje);
  const nome = comparaMes ? nomeDoMes(anterior) : textoDoPeriodo(anterior, hoje);
  if (Math.abs(variacao) <= VARIACAO_PARECIDA) return `Parecida com a de ${nome}`;
  return `${Math.abs(variacao)}% a ${variacao < 0 ? 'menos' : 'mais'} que ${comparaMes ? 'em' : 'de'} ${nome}`;
}

export function numerosPorDia(
  dias: ArResumoDia[],
  periodo: Periodo,
  hoje: string,
  mediaDoPeriodo: number,
  tarifa: number,
): NumeroDoConsumo[] {
  const numero = numeroDaMedia(mediaDosDiasCompletos(dias, periodo, hoje) ?? mediaDoPeriodo, 'kwh', tarifa);
  const detalhe = [numero.detalhe, comparacaoDaMedia(dias, periodo, hoje)].filter(Boolean).join(' · ');
  const ehEsteMes = periodo.ate === hoje && ehMes(periodo, hoje);
  return [...(ehEsteMes ? [numeroDaPrevisao(previsaoDoMes(dias, hoje), tarifa)] : []), { ...numero, detalhe }];
}

export function inicioDaLeitura(periodo: Periodo, hoje: string): string {
  const de = periodoAnterior(periodo, hoje)?.de ?? periodo.de;
  return quantosDias({ de, ate: periodo.ate }) > MAXIMO_DE_DIAS ? periodo.de : de;
}

export function numeroDoSol(
  sol: ArComSol[] | null,
  visiveis: [string, string][],
  erro: string | null,
): NumeroDoConsumo {
  const rotulo = 'Com sol';
  if (!sol) return erro ? { rotulo, valor: '—', detalhe: 'sem o histórico da geração agora' } : { rotulo, valor: '…' };
  const escolhidos = sol.filter((s) => visiveis.some(([id]) => id === s.aparelho));
  const kwh = soma(escolhidos.map((s) => s.kwh));
  if (kwh === 0) return { rotulo, valor: '—' };
  const comSol = soma(escolhidos.map((s) => s.kwhComSol));
  return {
    rotulo,
    valor: `até ${Math.round((comSol / kwh) * 100)}%`,
    detalhe: `${duasCasas(comSol).toLocaleString('pt-BR')} kWh enquanto as placas geravam`,
  };
}
