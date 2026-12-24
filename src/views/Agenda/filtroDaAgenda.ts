import type { ItemAgenda, TipoItemAgenda } from '../../types/agenda';
import { chavesDe } from '../../utils/chaves';
import { COR_TIPO, itensPorDia } from './calendario';
import type { ItensDaTela } from './telaDaAgenda';

const TIPOS = chavesDe(COR_TIPO);

export function tiposOcultos(parametro: string | null): TipoItemAgenda[] {
  const pedidos = new Set((parametro ?? '').split(','));
  return TIPOS.filter((tipo) => pedidos.has(tipo));
}

export const parametroDosOcultos = (ocultos: readonly TipoItemAgenda[]): string | null =>
  ocultos.length > 0 ? ocultos.join(',') : null;

export const alternarTipo = (ocultos: readonly TipoItemAgenda[], tipo: TipoItemAgenda): TipoItemAgenda[] =>
  TIPOS.filter((t) => (t === tipo ? !ocultos.includes(t) : ocultos.includes(t)));

export const semOsTipos = (itens: readonly ItemAgenda[], ocultos: readonly TipoItemAgenda[]): ItemAgenda[] =>
  itens.filter((item) => !ocultos.includes(item.tipo));

export function tiposDaLegenda(itens: readonly ItemAgenda[], ocultos: readonly TipoItemAgenda[]): TipoItemAgenda[] {
  const presentes = new Set([...itens.map((item) => item.tipo), ...ocultos]);
  return TIPOS.filter((tipo) => presentes.has(tipo));
}

export const textoDosOcultos = (quantos: number): string =>
  quantos === 1 ? '1 item oculto pelo filtro' : `${quantos} itens ocultos pelo filtro`;

export const textoDoVazio = (quando: 'hoje' | 'neste período', temOcultos: boolean): string =>
  temOcultos ? `Nada à mostra ${quando}: há itens ocultos pelo filtro.` : `Nada marcado ${quando}.`;

export interface TelaFiltrada {
  tipos: TipoItemAgenda[];
  porDia: ReadonlyMap<string, ItemAgenda[]>;
  paraTras: ItemAgenda[];
  quantosOcultos: number;
  diasComOcultos: ReadonlySet<string>;
}

export function filtrarTela(
  { doPeriodo, paraTras }: ItensDaTela,
  dias: readonly string[],
  ocultos: readonly TipoItemAgenda[],
): TelaFiltrada {
  const todos = [...paraTras, ...doPeriodo];
  const escondidosDoPeriodo = doPeriodo.filter((item) => ocultos.includes(item.tipo));
  return {
    tipos: tiposDaLegenda(todos, ocultos),
    porDia: itensPorDia(semOsTipos(doPeriodo, ocultos), dias),
    paraTras: semOsTipos(paraTras, ocultos),
    quantosOcultos: todos.length - semOsTipos(todos, ocultos).length,
    diasComOcultos: new Set(itensPorDia(escondidosDoPeriodo, dias).keys()),
  };
}
