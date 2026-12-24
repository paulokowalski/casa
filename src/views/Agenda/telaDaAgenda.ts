import { dataLonga, diaMes, hora, periodoDoItem, situacao, somarDias, type Visao } from './calendario';
import { DIAS_AGENDA_ATRAS, compromissosParaTras } from '../../lib/avisos';
import { podeMarcar, seRepete, ultimoDia } from '../../lib/itemDaAgenda';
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

function quandoExcluir(item: ItemAgenda, exclusao: Exclusao): string {
  if (seRepete(item) && exclusao === 'TUDO') return ' (todas as datas)';
  return item.dataFim ? ` de ${diaMes(item.data)} a ${diaMes(item.dataFim)}` : ` de ${dataLonga(item.data)}`;
}

export type Exclusao = 'SO_ESTA_DATA' | 'TUDO';

const SEPARADOR = '|';

export const alvoDaExclusao = (id: string, data?: string): string => (data ? `${id}${SEPARADOR}${data}` : id);

export function separarAlvo(alvo: string): { id: string; data: string | null } {
  const [id, data = null] = alvo.split(SEPARADOR);
  return { id, data };
}

export const mensagemDaExclusao = (item: ItemAgenda, exclusao: Exclusao = 'TUDO'): string =>
  `"${item.titulo}"${quandoExcluir(item, exclusao)} excluído.`;

export function direcaoDoArraste(inicio: PontoDoToque, fim: PontoDoToque): 1 | -1 | null {
  const horizontal = fim.x - inicio.x;
  const vertical = fim.y - inicio.y;
  const ehArrasteParaOLado = Math.abs(horizontal) >= ARRASTE_MINIMO_PX && Math.abs(horizontal) > 2 * Math.abs(vertical);
  if (!ehArrasteParaOLado) return null;
  return horizontal < 0 ? 1 : -1;
}

export const semOsOcultos = (itens: ItemAgenda[], ocultos: ReadonlySet<string>): ItemAgenda[] =>
  itens.filter(
    ({ compromissoId: id, data }) =>
      id === null || !(ocultos.has(alvoDaExclusao(id)) || ocultos.has(alvoDaExclusao(id, data))),
  );

const mostraParaTras = (visao: Visao, dias: readonly string[], hoje: string) =>
  visao === 'programacao' && dias.includes(hoje);

export function periodoDaBusca(visao: Visao, dias: readonly string[], hoje: string): { de: string; ate: string } {
  const ate = dias[dias.length - 1];
  if (!mostraParaTras(visao, dias, hoje)) return { de: dias[0], ate };
  const limite = somarDias(hoje, -DIAS_AGENDA_ATRAS);
  return { de: limite < dias[0] ? limite : dias[0], ate };
}

export interface ItensDaTela {
  doPeriodo: ItemAgenda[];
  paraTras: ItemAgenda[];
}

export function itensDaTela(
  itens: readonly ItemAgenda[],
  visao: Visao,
  dias: readonly string[],
  hoje: string,
): ItensDaTela {
  const antesDoPeriodo = (i: ItemAgenda) => ultimoDia(i) < dias[0];
  const doPeriodo = itens.filter((i) => !antesDoPeriodo(i) && i.data <= dias[dias.length - 1]);
  if (!mostraParaTras(visao, dias, hoje)) return { doPeriodo, paraTras: [] };
  const aoMeioDia = new Date(`${hoje}T12:00:00`);
  return { doPeriodo, paraTras: compromissosParaTras(itens, aoMeioDia).filter(antesDoPeriodo) };
}

export const resumoParaTras = (item: ItemAgenda, hoje: string): string =>
  `${periodoDoItem(item) ?? diaMes(item.data)} · ${situacao(item, hoje)}`;

export const dataDepoisDeSalvar = (editando: boolean, salvo: ItemAgenda, dataOlhada: string): string =>
  editando && !podeMarcar(salvo) ? dataOlhada : salvo.data;

export function anoEMesDe(dataOlhada: string): { ano: number; mes: number } {
  const [ano, mes] = dataOlhada.split('-').map(Number);
  return { ano, mes: mes - 1 };
}
