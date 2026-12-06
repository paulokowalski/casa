import { TablePagination } from '@mui/material';
import { LINHAS_POR_PAGINA } from './paginas';
import { rotuloBotaoPagina } from '../../../utils/paginacao';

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
      getItemAriaLabel={rotuloBotaoPagina}
      sx={{ borderTop: 1, borderColor: 'divider' }}
    />
  );
}
