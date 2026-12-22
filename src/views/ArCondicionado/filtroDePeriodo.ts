import { formatDateBR } from '../../utils/format';
import { diaVizinho } from './apoio';

export interface Periodo {
  de: string;
  ate: string;
}

export const ATALHOS_DE_DIAS = [1, 3, 5, 10];
const MAXIMO_DE_DIAS = 366;
const MS_POR_DIA = 86_400_000;

const quantosDias = ({ de, ate }: Periodo) => (Date.parse(ate) - Date.parse(de)) / MS_POR_DIA + 1;

const diaEMes = (data: string) => formatDateBR(data).slice(0, 5);

export const ultimosDias = (dias: number, hoje: string): Periodo => ({ de: diaVizinho(hoje, 1 - dias), ate: hoje });

export const ehUmDia = ({ de, ate }: Periodo) => de === ate;

export const atalhoDoPeriodo = ({ de, ate }: Periodo, hoje: string): number | null =>
  ATALHOS_DE_DIAS.find((dias) => ate === hoje && ultimosDias(dias, hoje).de === de) ?? null;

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
