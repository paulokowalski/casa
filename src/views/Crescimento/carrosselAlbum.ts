import { dataCurta } from './formato';
import type { Album, Lugar } from '../../types/crescimento';

export type MarcadorDasPaginas = 'nenhum' | 'pontos' | 'contador';

export interface PosicaoDoCartao {
  inicio: number;
  largura: number;
}

const MAXIMO_DE_PONTOS = 12;

const dataDaPagina = (lugar: Lugar) => lugar.data ?? lugar.dataPrevista ?? '';

export const paginasComFoto = (album: Album): Lugar[] =>
  [...album.mesversarios, ...album.primeirasVezes, ...album.especiais]
    .filter((lugar) => lugar.capa)
    .sort((a, b) => dataDaPagina(b).localeCompare(dataDaPagina(a)));

export function tituloDaPagina(lugar: Lugar): string {
  const temNumero = lugar.tipo === 'MESVERSARIO' && lugar.numero && /^\d/.test(lugar.numero);
  if (!temNumero) return lugar.titulo;
  return `${lugar.numero} ${lugar.unidade ?? ''}`.trim();
}

export function legendaDaPagina(lugar: Lugar): string {
  const data = dataCurta(lugar.data ?? lugar.dataPrevista);
  if (!lugar.pesoKg) return data;
  return `${data} · ${lugar.pesoKg.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} kg`;
}

export function indiceMaisPertoDoCentro(cartoes: PosicaoDoCartao[], centro: number): number {
  const distancias = cartoes.map(({ inicio, largura }) => Math.abs(inicio + largura / 2 - centro));
  const menor = Math.min(...distancias);
  return Math.max(0, distancias.indexOf(menor));
}

export function rolagemParaCentralizar(trilho: PosicaoDoCartao, cartao: PosicaoDoCartao): number {
  return cartao.inicio - trilho.inicio - (trilho.largura - cartao.largura) / 2;
}

export const paginaSeguinteEmCiclo = (ativa: number, total: number): number => (ativa + 1 >= total ? 0 : ativa + 1);

export function marcadorDasPaginas(total: number): MarcadorDasPaginas {
  if (total <= 1) return 'nenhum';
  return total > MAXIMO_DE_PONTOS ? 'contador' : 'pontos';
}
