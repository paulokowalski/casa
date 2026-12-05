import { useState } from 'react';

export const LINHAS_POR_PAGINA = 20;

/** Página atual de uma lista que já está toda no navegador (volta para a última página se a lista encolher). */
export function usePaginaLocal<T>(itens: T[]) {
  const [pagina, setPagina] = useState(0);
  const ultima = Math.max(0, Math.ceil(itens.length / LINHAS_POR_PAGINA) - 1);
  const atual = Math.min(pagina, ultima);
  const visiveis = itens.slice(atual * LINHAS_POR_PAGINA, (atual + 1) * LINHAS_POR_PAGINA);
  return { visiveis, pagina: atual, setPagina, total: itens.length };
}
