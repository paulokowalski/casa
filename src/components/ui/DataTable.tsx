import { useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  useMediaQuery,
  useTheme,
  type SxProps,
  type Theme,
} from '@mui/material';
import { rotuloBotaoPagina } from '../../utils/paginacao';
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

const celula = (extra?: SxProps<Theme>) =>
  [{ '&:first-of-type': { pl: 3 }, '&:last-of-type': { pr: 3 } }, ...[extra ?? {}].flat()] as SxProps<Theme>;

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
  const lastPage = Math.max(0, Math.ceil(total / rowsPerPage) - 1);
  const currentPage = serverPagination?.page ?? Math.min(page, lastPage);
  const visible = useMemo(
    () => (serverPagination ? rows : rows.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage)),
    [rows, serverPagination, currentPage, rowsPerPage],
  );
  const semEscolhaDeTamanho = rowsPerPageOptions.length <= 1;
  const mostrarRodape = rows.length > 0 && (footer != null || !semEscolhaDeTamanho || total > rowsPerPage);

  const cell = (col: DataColumn<T>, row: T): ReactNode =>
    col.render ? col.render(row) : ((row as Record<string, unknown>)[col.id] as ReactNode);

  return (
    <Box>
      {loading && <LinearProgress sx={{ height: 2, borderRadius: 0 }} aria-label="Carregando" />}

      {!loading && rows.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : isMobile ? (
        <Box component="ul" aria-label={ariaLabel} sx={{ listStyle: 'none', m: 0, p: 0, opacity: loading ? 0.6 : 1 }}>
          {visible.map((row, i) => (
            <Box
              component="li"
              key={getRowKey(row, i)}
              sx={
                [
                  { px: 2, py: dense ? 1 : 1.5, borderTop: 1, borderColor: 'divider' },
                  ...[rowSx?.(row) ?? {}].flat(),
                ] as SxProps<Theme>
              }
            >
              {renderMobileRow ? (
                renderMobileRow(row)
              ) : (
                <Box
                  component="dl"
                  sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 0.5 }}
                >
                  {columns.map((col) => (
                    <Box key={col.id} sx={{ display: 'contents' }}>
                      <Box component="dt" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
                        {col.header}
                      </Box>
                      <Box component="dd" sx={{ m: 0, textAlign: 'right', fontSize: '0.875rem' }}>
                        {cell(col, row)}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          ))}
        </Box>
      ) : (
        <TableContainer sx={{ overflowX: 'auto', opacity: loading ? 0.6 : 1 }}>
          <Table size={dense ? 'small' : 'medium'} sx={{ minWidth }} aria-label={ariaLabel}>
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell key={col.id} align={col.align} sx={celula({ width: col.width })}>
                    {col.header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((row, i) => (
                <TableRow key={getRowKey(row, i)} hover sx={rowSx?.(row)}>
                  {columns.map((col) => (
                    <TableCell key={col.id} align={col.align} sx={celula(col.cellSx)}>
                      {cell(col, row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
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
