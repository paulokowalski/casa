export const soDigitos = (texto: string) => texto.replace(/\D/g, '');

export const wattsDaEtiqueta = (texto: string): number | null => (texto.trim() === '' ? null : Number(texto));

export const textoDoFiltro = (filtro: number | null): string | null =>
  filtro === null ? null : `Filtro ${Math.round(filtro)}%`;
