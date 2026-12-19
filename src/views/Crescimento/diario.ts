import type { Foto, ItemLinhaDoTempo, Medicao, MedidaAvaliada, Registro, TipoRegistro } from '../../types/crescimento';
import { cm, dataLonga, kg, percentil } from './formato';

export type Filtro = 'TUDO' | TipoRegistro | 'FOTOS';

export const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'TUDO', rotulo: 'Tudo' },
  { id: 'FOTOS', rotulo: 'Com fotos' },
  { id: 'MOMENTO', rotulo: 'Momentos' },
  { id: 'PESAGEM', rotulo: 'Pesagens' },
  { id: 'CONSULTA', rotulo: 'Consultas' },
];

const FOTOS_NO_ITEM = 4;

export interface GrupoDoMes {
  mes: number;
  itens: ItemLinhaDoTempo[];
}

export function consultaDoFiltro(filtro: Filtro): { tipo: TipoRegistro | null; soComFotos: boolean } {
  if (filtro === 'TUDO') return { tipo: null, soComFotos: false };
  if (filtro === 'FOTOS') return { tipo: null, soComFotos: true };
  return { tipo: filtro, soComFotos: false };
}

export const tipoInicialDoFiltro = (filtro: Filtro): TipoRegistro =>
  filtro === 'PESAGEM' || filtro === 'CONSULTA' ? filtro : 'MOMENTO';

export function agruparPorMesDeVida(itens: ItemLinhaDoTempo[]): GrupoDoMes[] {
  return itens.reduce<GrupoDoMes[]>((grupos, item) => {
    const ultimo = grupos.at(-1);
    if (ultimo?.mes !== item.mesDeVida) return [...grupos, { mes: item.mesDeVida, itens: [item] }];
    return [...grupos.slice(0, -1), { ...ultimo, itens: [...ultimo.itens, item] }];
  }, []);
}

const comPercentil = (texto: string, medida: MedidaAvaliada) =>
  [texto, percentil(medida.percentil)].filter(Boolean).join(' ');

export function textoDasMedidas(m: Medicao): string {
  return [
    m.peso && comPercentil(kg(m.peso.valor), m.peso),
    m.comprimento && comPercentil(cm(m.comprimento.valor), m.comprimento),
    m.perimetro && comPercentil(`cabeça ${cm(m.perimetro.valor)}`, m.perimetro),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function fotosParaMostrar(fotos: Foto[]): { mostrar: Foto[]; resto: number } {
  const mostrar = fotos.slice(0, FOTOS_NO_ITEM);
  return { mostrar, resto: fotos.length - mostrar.length };
}

export const chaveDoItem = (item: ItemLinhaDoTempo) =>
  item.registro?.id ?? item.medicao?.id ?? `${item.data}-${item.mesDeVida}`;

export const legendaDaFoto = (registro: Registro) => registro.texto ?? dataLonga(registro.data);

export const textoSemItens = (filtro: Filtro) =>
  filtro === 'TUDO' ? 'Nada registrado ainda.' : 'Nada registrado com este filtro.';
