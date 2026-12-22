import { mesIdx, type MesRef } from './parcelas';

export type Passo = -1 | 1;

const emOrdem = (codigos: readonly string[]) => [...codigos].sort((a, b) => Number(a) - Number(b));

export function vizinhoNaLista(codigos: readonly string[], atual: string, passo: Passo): string | null {
  const ordenados = emOrdem(codigos);
  const posicao = ordenados.indexOf(atual);
  return posicao < 0 ? null : (ordenados[posicao + passo] ?? null);
}

export function limitesDosAnos(ref: MesRef, anos: readonly number[]): { primeiro: boolean; ultimo: boolean } {
  return {
    primeiro: mesIdx(ref) <= mesIdx({ ano: Math.min(...anos), mes: 1 }),
    ultimo: mesIdx(ref) >= mesIdx({ ano: Math.max(...anos), mes: 12 }),
  };
}

export function mesDeEntrada(codigos: readonly string[], passo: Passo): string | null {
  return emOrdem(codigos).at(passo === 1 ? 0 : -1) ?? null;
}
