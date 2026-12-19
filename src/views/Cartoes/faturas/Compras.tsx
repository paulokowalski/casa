import { useMemo, useState } from 'react';
import { Box, Button, Paper, Stack, TablePagination, Typography } from '@mui/material';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { rotuloBotaoPagina } from '../../../utils/paginacao';
import { linhasDaPagina } from '../../../utils/paginaDaTabela';
import { POR_PAGINA, nomeMes } from './apoio';
import {
  estaFiltrando,
  filtrarCompras,
  maisRecentesPrimeiro,
  pessoasDasCompras,
  resumoDasCompras,
  textoSemCompras,
  type FiltroDasCompras,
} from './comprasDaFatura';
import { FiltrosDasCompras } from './FiltrosDasCompras';
import { LinhaDaCompra } from './LinhaDaCompra';

const SEM_FILTRO: FiltroDasCompras = { busca: '', tipo: 'todas', pessoa: '' };

export function Compras({
  fatura,
  ano,
  mes,
}: Readonly<{ fatura: FaturaDoCartao | undefined; ano: number; mes: number }>) {
  const [filtro, setFiltro] = useState(SEM_FILTRO);
  const [porPagina, setPorPagina] = useState(POR_PAGINA[0]);
  const todas = useMemo(() => maisRecentesPrimeiro(fatura?.parcelas ?? []), [fatura]);
  const pessoas = useMemo(() => pessoasDasCompras(todas), [todas]);
  const filtradas = useMemo(() => filtrarCompras(todas, filtro), [todas, filtro]);

  const contexto = `${ano}-${mes}|${filtro.busca}|${filtro.tipo}|${filtro.pessoa}|${porPagina}`;
  const [pagina, setPagina] = useState({ contexto, n: 0 });
  const n = pagina.contexto === contexto ? pagina.n : 0;
  const visiveis = linhasDaPagina(filtradas, n, porPagina);
  const filtrando = estaFiltrando(filtro);
  const mudar = (parte: Partial<FiltroDasCompras>) => setFiltro((atual) => ({ ...atual, ...parte }));

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={`Compras da fatura de ${nomeMes(mes)} de ${ano}`}
      sx={{ borderRadius: '16px', border: 0, overflow: 'hidden' }}
    >
      <Box sx={{ p: { xs: 2, md: 2.5 }, borderBottom: 1, borderColor: 'divider' }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Typography variant="subtitle2" component="h3">
            Compras da fatura
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {resumoDasCompras(filtradas, todas, filtrando)}
          </Typography>
        </Stack>
        <FiltrosDasCompras filtro={filtro} pessoas={pessoas} mudar={mudar} />
      </Box>

      {filtradas.length === 0 ? (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {textoSemCompras(todas)}
          </Typography>
          {filtrando && (
            <Button size="small" onClick={() => setFiltro(SEM_FILTRO)} sx={{ mt: 1 }}>
              Limpar filtros
            </Button>
          )}
        </Box>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {visiveis.map((p, i) => (
            <LinhaDaCompra key={`${p.compraId}-${p.numeroParcela}`} parcela={p} primeira={i === 0} />
          ))}
        </Box>
      )}

      {filtradas.length > POR_PAGINA[0] && (
        <TablePagination
          component="div"
          count={filtradas.length}
          page={n}
          onPageChange={(_e, p) => setPagina({ contexto, n: p })}
          rowsPerPage={porPagina}
          onRowsPerPageChange={(e) => setPorPagina(parseInt(e.target.value, 10))}
          rowsPerPageOptions={POR_PAGINA}
          labelRowsPerPage="Por página"
          getItemAriaLabel={rotuloBotaoPagina}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={{ borderTop: 1, borderColor: 'divider' }}
        />
      )}
    </Paper>
  );
}
