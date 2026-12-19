import { dataLonga, diaMes, hora } from './calendario';
import type { CompromissoInput, ItemAgenda } from '../../types/agenda';

export interface PontoDoToque {
  x: number;
  y: number;
}

const ARRASTE_MINIMO_PX = 60;

export const compromissoVazio = (data: string): CompromissoInput => ({
  titulo: '',
  data,
  hora: null,
  local: null,
  observacao: null,
  alerta: 'NO_DIA',
  dataFim: null,
  repeticao: 'NAO',
  repetirAte: null,
});

export const dataDoNovoCompromisso = (dataOlhada: string, hoje: string): string =>
  dataOlhada < hoje ? hoje : dataOlhada;

export const paraEditar = (compromisso: ItemAgenda): CompromissoInput => ({
  titulo: compromisso.titulo,
  data: compromisso.data,
  hora: hora(compromisso.hora),
  local: compromisso.local,
  observacao: compromisso.detalhe,
  alerta: compromisso.alerta ?? 'NO_DIA',
  dataFim: compromisso.dataFim,
  repeticao: compromisso.repeticao ?? 'NAO',
  repetirAte: compromisso.repetirAte ?? null,
});

function quandoExcluir(item: ItemAgenda): string {
  if (item.repeticao && item.repeticao !== 'NAO') return ' (todas as datas)';
  return item.dataFim ? ` de ${diaMes(item.data)} a ${diaMes(item.dataFim)}` : ` de ${dataLonga(item.data)}`;
}

export const mensagemDaExclusao = (item: ItemAgenda): string => `"${item.titulo}"${quandoExcluir(item)} excluído.`;

export function direcaoDoArraste(inicio: PontoDoToque, fim: PontoDoToque): 1 | -1 | null {
  const horizontal = fim.x - inicio.x;
  const vertical = fim.y - inicio.y;
  const ehArrasteParaOLado = Math.abs(horizontal) >= ARRASTE_MINIMO_PX && Math.abs(horizontal) > 2 * Math.abs(vertical);
  if (!ehArrasteParaOLado) return null;
  return horizontal < 0 ? 1 : -1;
}

export const semOsOcultos = (itens: ItemAgenda[], ocultos: ReadonlySet<string>): ItemAgenda[] =>
  itens.filter((item) => !(item.compromissoId && ocultos.has(item.compromissoId)));

export function anoEMesDe(dataOlhada: string): { ano: number; mes: number } {
  const [ano, mes] = dataOlhada.split('-').map(Number);
  return { ano, mes: mes - 1 };
}
