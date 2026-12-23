import { formatDateBR } from '../../utils/format';
import { diaVizinho } from './apoio';

export interface Periodo {
  de: string;
  ate: string;
}

export type Atalho = number | 'mes';

export const ATALHOS_DE_DIAS = [1, 3, 5, 10];
export const MAXIMO_DE_DIAS = 366;
const MS_POR_DIA = 86_400_000;
const DIAS_ATE_O_MES_SEGUINTE = 31;

export const quantosDias = ({ de, ate }: Periodo) => (Date.parse(ate) - Date.parse(de)) / MS_POR_DIA + 1;

const diaEMes = (data: string) => formatDateBR(data).slice(0, 5);

export const ultimosDias = (dias: number, hoje: string): Periodo => ({ de: diaVizinho(hoje, 1 - dias), ate: hoje });

export const ehUmDia = ({ de, ate }: Periodo) => de === ate;

const primeiroDiaDoMes = (data: string) => `${data.slice(0, 7)}-01`;

export const ultimoDiaDoMes = (data: string) =>
  diaVizinho(primeiroDiaDoMes(diaVizinho(primeiroDiaDoMes(data), DIAS_ATE_O_MES_SEGUINTE)), -1);

export const mesAte = (hoje: string): Periodo => ({ de: primeiroDiaDoMes(hoje), ate: hoje });

function mesDe(data: string, hoje: string): Periodo {
  const ultimoDia = ultimoDiaDoMes(data);
  return { de: primeiroDiaDoMes(data), ate: ultimoDia < hoje ? ultimoDia : hoje };
}

export function ehMes(periodo: Periodo, hoje: string): boolean {
  const mes = mesDe(periodo.de, hoje);
  return !ehUmDia(periodo) && periodo.de === mes.de && periodo.ate === mes.ate;
}

export const mesVizinho = ({ de }: Periodo, delta: 1 | -1, hoje: string): Periodo =>
  mesDe(diaVizinho(delta === 1 ? ultimoDiaDoMes(de) : primeiroDiaDoMes(de), delta), hoje);

export function periodoAnterior(periodo: Periodo, hoje: string): Periodo | null {
  if (ehUmDia(periodo)) return null;
  if (ehMes(periodo, hoje)) return mesVizinho(periodo, -1, hoje);
  return { de: diaVizinho(periodo.de, -quantosDias(periodo)), ate: diaVizinho(periodo.de, -1) };
}

export function atalhoDoPeriodo(periodo: Periodo, hoje: string): Atalho | null {
  if (periodo.ate !== hoje) return null;
  const dias = ATALHOS_DE_DIAS.find((d) => ultimosDias(d, hoje).de === periodo.de);
  return dias ?? (ehMes(periodo, hoje) ? 'mes' : null);
}

export const datasDoPeriodo = (periodo: Periodo): string[] =>
  Array.from({ length: quantosDias(periodo) }, (_, i) => diaVizinho(periodo.de, i));

export function erroDoPeriodo(periodo: Periodo, hoje: string): string | null {
  if (periodo.de > periodo.ate) return 'A data inicial precisa ser anterior ou igual à final.';
  if (periodo.ate > hoje) return 'O período não pode passar de hoje.';
  if (quantosDias(periodo) > MAXIMO_DE_DIAS) return `Escolha no máximo ${MAXIMO_DE_DIAS} dias.`;
  return null;
}

export function textoDoPeriodo(periodo: Periodo, hoje: string): string {
  const { de, ate } = periodo;
  if (ehUmDia(periodo)) return de === hoje ? 'hoje' : formatDateBR(de);
  const mesmoAno = de.slice(0, 4) === ate.slice(0, 4);
  return mesmoAno ? `${diaEMes(de)} a ${diaEMes(ate)}` : `${formatDateBR(de)} a ${formatDateBR(ate)}`;
}

export function semLeiturasNoPeriodo(periodo: Periodo, hoje: string): string {
  const texto = textoDoPeriodo(periodo, hoje);
  if (texto === 'hoje') return 'Sem leituras hoje.';
  return `Sem leituras ${ehUmDia(periodo) ? 'em' : 'de'} ${texto}.`;
}
