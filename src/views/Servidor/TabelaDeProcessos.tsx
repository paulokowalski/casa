import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import type { ProcessoServidor } from '../../types/servidor';
import { bytes, numero } from './formatos';
import { COLUNAS, corDaCpu, estadoLegivel, tempoCpu, type Coluna, type Ordem } from './processos';

const soComputador = { display: { xs: 'none', md: 'table-cell' } } as const;

const ROLAGEM_SEMPRE_VISIVEL_NO_PE = {
  maxHeight: '70vh',
  '&::-webkit-scrollbar': { height: 10, width: 10 },
  '&::-webkit-scrollbar-thumb': { bgcolor: 'action.disabled', borderRadius: 5 },
} as const;

interface TabelaDeProcessosProps {
  linhas: ProcessoServidor[];
  lido: boolean;
  ordem: Ordem;
  aoOrdenar: (coluna: Coluna) => void;
}

export function TabelaDeProcessos({ linhas, lido, ordem, aoOrdenar }: Readonly<TabelaDeProcessosProps>) {
  return (
    <TableContainer sx={ROLAGEM_SEMPRE_VISIVEL_NO_PE}>
      <Table size="small" stickyHeader aria-label="Processos do servidor">
        <TableHead>
          <TableRow>
            {COLUNAS.map((c) => (
              <TableCell
                key={c.id}
                align={c.numerica ? 'right' : 'left'}
                sortDirection={ordem.coluna === c.id ? (ordem.desc ? 'desc' : 'asc') : false}
                sx={c.soComputador ? soComputador : undefined}
              >
                <TableSortLabel
                  active={ordem.coluna === c.id}
                  direction={ordem.coluna === c.id && !ordem.desc ? 'asc' : 'desc'}
                  onClick={() => aoOrdenar(c.id)}
                >
                  {c.rotulo}
                </TableSortLabel>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody sx={{ '& td': { fontFamily: 'monospace', fontSize: '0.75rem', py: 0.5 } }}>
          {linhas.map((p) => (
            <TableRow key={p.pid} hover>
              <TableCell align="right" sx={soComputador}>
                {p.pid}
              </TableCell>
              <TableCell sx={soComputador}>{p.usuario}</TableCell>
              <TableCell align="right" sx={{ color: corDaCpu(p.cpuPct) }}>
                {numero(p.cpuPct, 1)}
              </TableCell>
              <TableCell align="right">{numero(p.memoriaPct, 1)}</TableCell>
              <TableCell align="right" sx={soComputador}>
                {bytes(p.memoriaBytes)}
              </TableCell>
              <TableCell align="right" sx={soComputador}>
                {tempoCpu(p.tempoCpuSegundos)}
              </TableCell>
              <TableCell sx={soComputador}>
                <Dica title={estadoLegivel(p.estado)}>
                  <span>{p.estado}</span>
                </Dica>
              </TableCell>
              <TableCell>{p.container}</TableCell>
              <TableCell sx={{ maxWidth: { xs: 320, md: 560 } }}>
                <Dica title={p.comando ?? p.nome} placement="bottom-start">
                  <Box
                    component="span"
                    sx={{
                      display: 'block',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      color: p.kernel ? 'text.secondary' : undefined,
                    }}
                  >
                    <Box component="strong" sx={{ fontWeight: 600 }}>
                      {p.nome}
                    </Box>
                    {p.comando && ` ${p.comando}`}
                  </Box>
                </Dica>
              </TableCell>
            </TableRow>
          ))}
          {lido && linhas.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUNAS.length} align="center" sx={{ py: 3 }}>
                Nenhum processo com esse filtro.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
