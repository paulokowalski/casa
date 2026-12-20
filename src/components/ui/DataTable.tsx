import { useMemo, useState, type ReactNode } from 'react';
import { Box, LinearProgress, TablePagination, useMediaQuery, useTheme, type SxProps, type Theme } from '@mui/material';
import { rotuloBotaoPagina } from '../../utils/paginacao';
import { linhasDaPagina, mostraRodape, ultimaPagina } from '../../utils/paginaDaTabela';
import { valorSimples } from '../../utils/chaves';
import { ListaNoCelular, TabelaNoComputador } from './CorpoDaTabela';
import { EmptyState } from './EmptyState';

export interface DataColumn<T> {
  id: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  render?: (row: T) => ReactNode;
  /** Estilo das células da coluna (quebra de linha, largura máxima, números alinhados). */
  cellSx?: SxProps<Theme>;
}

/** Quando a lista vem do servidor uma página por vez: as linhas já são a página atual. */
export interface ServerPagination {
  total: number;
  page: number;
  onPage: (page: number) => void;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  renderMobileRow?: (row: T) => ReactNode;
  rowSx?: (row: T) => SxProps<Theme> | undefined;
  minWidth?: number;
  rowsPerPageOptions?: readonly number[];
  defaultRowsPerPage?: number;
  footer?: ReactNode;
  /** Linhas mais baixas, para listas longas. */
  dense?: boolean;
  /** Nome da tabela para leitores de tela. */
  ariaLabel?: string;
  serverPagination?: ServerPagination;
  /** Quando este valor muda (outro mês, outra busca, outro filtro), a tabela volta para a primeira página. */
  voltarAoInicio?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading,
  emptyMessage = 'Nenhum registro encontrado.',
  renderMobileRow,
  rowSx,
  minWidth = 720,
  rowsPerPageOptions = [10, 25, 50],
  defaultRowsPerPage = 10,
  footer,
  dense,
  ariaLabel,
  serverPagination,
  voltarAoInicio,
}: Readonly<DataTableProps<T>>) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage);
  const [inicioVisto, setInicioVisto] = useState(voltarAoInicio);
  if (inicioVisto !== voltarAoInicio) {
    setInicioVisto(voltarAoInicio);
    setPage(0);
  }

  const total = serverPagination?.total ?? rows.length;
  const currentPage = serverPagination?.page ?? Math.min(page, ultimaPagina(total, rowsPerPage));
  const visible = useMemo(
    () => (serverPagination ? rows : linhasDaPagina(rows, currentPage, rowsPerPage)),
    [rows, serverPagination, currentPage, rowsPerPage],
  );
  const mostrarRodape = mostraRodape({
    linhas: rows.length,
    temRodape: footer != null,
    opcoesDeTamanho: rowsPerPageOptions.length,
    total,
    porPagina: rowsPerPage,
  });

  const cell = (col: DataColumn<T>, row: T): ReactNode => (col.render ? col.render(row) : valorSimples(row, col.id));
  const corpo = { columns, visible, getRowKey, loading, renderMobileRow, rowSx, minWidth, dense, ariaLabel, cell };

  return (
    <Box>
      {loading && <LinearProgress sx={{ height: 2, borderRadius: 0 }} aria-label="Carregando" />}

      {!loading && rows.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : isMobile ? (
        <ListaNoCelular {...corpo} />
      ) : (
        <TabelaNoComputador {...corpo} />
      )}

      {mostrarRodape && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            borderTop: 1,
            borderColor: 'divider',
            pl: { xs: 2, md: 3 },
            pr: 1,
          }}
        >
          <Box sx={{ fontSize: '0.8125rem', color: 'text.secondary', py: 1 }}>{footer}</Box>
          <TablePagination
            component="div"
            count={total}
            page={currentPage}
            onPageChange={(_e, p) => (serverPagination ? serverPagination.onPage(p) : setPage(p))}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={isMobile ? [] : rowsPerPageOptions}
            labelRowsPerPage="Por página"
            getItemAriaLabel={rotuloBotaoPagina}
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count.toLocaleString('pt-BR')}`}
          />
        </Box>
      )}
    </Box>
  );
}
