export function ultimaPagina(total: number, porPagina: number): number {
  return Math.max(0, Math.ceil(total / porPagina) - 1);
}

export function linhasDaPagina<T>(linhas: T[], pagina: number, porPagina: number): T[] {
  return linhas.slice(pagina * porPagina, pagina * porPagina + porPagina);
}

export interface RodapeDaTabela {
  linhas: number;
  temRodape: boolean;
  opcoesDeTamanho: number;
  total: number;
  porPagina: number;
}

export function mostraRodape(r: RodapeDaTabela): boolean {
  if (r.linhas === 0) return false;
  return r.temRodape || r.opcoesDeTamanho > 1 || r.total > r.porPagina;
}
