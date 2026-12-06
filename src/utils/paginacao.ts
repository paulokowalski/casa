const ROTULOS = {
  first: 'Primeira página',
  last: 'Última página',
  next: 'Próxima página',
  previous: 'Página anterior',
} as const;

/** Nome dos botões de página do TablePagination (o padrão do MUI vem em inglês). */
export const rotuloBotaoPagina = (tipo: keyof typeof ROTULOS) => ROTULOS[tipo];
