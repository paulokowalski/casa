import type { ReactNode } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  type SxProps,
  type Theme,
} from '@mui/material';
import type { DataColumn } from './DataTable';

const BORDAS_DA_CELULA = { '&:first-of-type': { pl: 3 }, '&:last-of-type': { pr: 3 } };

const emLista = (sx?: SxProps<Theme>) => (Array.isArray(sx) ? sx : [sx]);

export interface CorpoDaTabelaProps<T> {
  columns: DataColumn<T>[];
  visible: T[];
  getRowKey: (row: T, index: number) => string | number;
  loading?: boolean;
  renderMobileRow?: (row: T) => ReactNode;
  rowSx?: (row: T) => SxProps<Theme> | undefined;
  minWidth: number;
  dense?: boolean;
  ariaLabel?: string;
  cell: (col: DataColumn<T>, row: T) => ReactNode;
}

export function ListaNoCelular<T>({
  columns,
  visible,
  getRowKey,
  loading,
  renderMobileRow,
  rowSx,
  dense,
  ariaLabel,
  cell,
}: Readonly<CorpoDaTabelaProps<T>>) {
  return (
    <Box component="ul" aria-label={ariaLabel} sx={{ listStyle: 'none', m: 0, p: 0, opacity: loading ? 0.6 : 1 }}>
      {visible.map((row, i) => (
        <Box
          component="li"
          key={getRowKey(row, i)}
          sx={[{ px: 2, py: dense ? 1 : 1.5, borderTop: 1, borderColor: 'divider' }, ...emLista(rowSx?.(row))]}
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
  );
}

export function TabelaNoComputador<T>({
  columns,
  visible,
  getRowKey,
  loading,
  rowSx,
  minWidth,
  dense,
  ariaLabel,
  cell,
}: Readonly<CorpoDaTabelaProps<T>>) {
  return (
    <TableContainer sx={{ overflowX: 'auto', opacity: loading ? 0.6 : 1 }}>
      <Table size={dense ? 'small' : 'medium'} sx={{ minWidth }} aria-label={ariaLabel}>
        <TableHead>
          <TableRow>
            {columns.map((col) => (
              <TableCell key={col.id} align={col.align} sx={[BORDAS_DA_CELULA, { width: col.width }]}>
                {col.header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((row, i) => (
            <TableRow key={getRowKey(row, i)} hover sx={rowSx?.(row)}>
              {columns.map((col) => (
                <TableCell key={col.id} align={col.align} sx={[BORDAS_DA_CELULA, ...emLista(col.cellSx)]}>
                  {cell(col, row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
