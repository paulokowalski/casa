import { TablePagination } from '@mui/material';
import { LINHAS_POR_PAGINA } from './paginas';

const ROTULOS = {
  first: 'Primeira página',
  last: 'Última página',
  next: 'Próxima página',
  previous: 'Página anterior',
} as const;

interface PaginacaoProps {
  total: number;
  pagina: number;
  onPagina: (pagina: number) => void;
}

/** Rodapé de tabela com 20 linhas por página; some quando tudo cabe numa página. */
export function Paginacao({ total, pagina, onPagina }: Readonly<PaginacaoProps>) {
  if (total <= LINHAS_POR_PAGINA) return null;
  return (
    <TablePagination
      component="div"
      count={total}
      page={pagina}
      onPageChange={(_e, p) => onPagina(p)}
      rowsPerPage={LINHAS_POR_PAGINA}
      rowsPerPageOptions={[]}
      labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count.toLocaleString('pt-BR')}`}
      getItemAriaLabel={(tipo) => ROTULOS[tipo]}
      sx={{ borderTop: 1, borderColor: 'divider' }}
    />
  );
}
