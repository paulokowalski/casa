export const LINHAS_POR_PAGINA = 20;

/** Como todas as tabelas do Pi-hole aparecem: compactas, 20 linhas por página e sem escolher o tamanho. */
export const TABELA_PIHOLE = {
  dense: true,
  rowsPerPageOptions: [],
  defaultRowsPerPage: LINHAS_POR_PAGINA,
  minWidth: 640,
} as const;

export const NUMERO = { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const;
