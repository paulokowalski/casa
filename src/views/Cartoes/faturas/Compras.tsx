import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TablePagination,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import { IconBadge } from '../../../components/ui/IconBadge';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { FaturaDoCartao, ParcelaDaFatura } from '../../../types/cartoes';
import { surface, tones } from '../../../styles/tokens';
import { rotuloBotaoPagina } from '../../../utils/paginacao';
import { formatCurrency, formatDateBR } from '../../../utils/format';
import { POR_PAGINA, Tipo, doTipo, nomeMes, parcelas, somarValores } from './apoio';
import { paraBusca } from '../../../utils/format';

export function Compras({
  fatura,
  ano,
  mes,
}: Readonly<{ fatura: FaturaDoCartao | undefined; ano: number; mes: number }>) {
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<Tipo>('todas');
  const [pessoa, setPessoa] = useState('');
  const [porPagina, setPorPagina] = useState(POR_PAGINA[0]);
  // Compra mais recente primeiro (dataCompra vem como yyyy-MM-dd, então a comparação de texto ordena por data).
  const todas = useMemo(
    () => [...(fatura?.parcelas ?? [])].sort((a, b) => b.dataCompra.localeCompare(a.dataCompra)),
    [fatura],
  );
  const pessoas = useMemo(() => [...new Set(todas.map((p) => p.pessoa))].sort(), [todas]);

  const filtradas = useMemo(() => {
    const termo = paraBusca(busca);
    return todas.filter(
      (p) =>
        doTipo(p, tipo) &&
        (!pessoa || p.pessoa === pessoa) &&
        (!termo || paraBusca(`${p.produto} ${p.pessoa}`).includes(termo)),
    );
  }, [todas, busca, tipo, pessoa]);

  const contexto = `${ano}-${mes}|${busca}|${tipo}|${pessoa}|${porPagina}`;
  const [pagina, setPagina] = useState({ contexto, n: 0 });
  const n = pagina.contexto === contexto ? pagina.n : 0;
  const visiveis = filtradas.slice(n * porPagina, n * porPagina + porPagina);
  const filtrando = Boolean(busca || pessoa || tipo !== 'todas');

  function limpar() {
    setBusca('');
    setTipo('todas');
    setPessoa('');
  }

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
            {filtrando
              ? `${filtradas.length} de ${todas.length} · ${formatCurrency(somarValores(filtradas))}`
              : parcelas(todas.length)}
          </Typography>
        </Stack>
        <Box
          sx={{
            mt: 1.5,
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: { xs: '1fr', md: pessoas.length > 1 ? '1fr auto 180px' : '1fr auto' },
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            placeholder="Buscar produto ou pessoa"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': 'Buscar compra' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <ToggleButtonGroup
            size="small"
            exclusive
            value={tipo}
            onChange={(_e, v: Tipo | null) => v && setTipo(v)}
            aria-label="Tipo de compra"
            sx={{ '& .MuiToggleButton-root': { px: 1.5, textTransform: 'none' } }}
          >
            <ToggleButton value="todas">Todas</ToggleButton>
            <ToggleButton value="parceladas">Parceladas</ToggleButton>
            <ToggleButton value="avista">À vista</ToggleButton>
            <ToggleButton value="estornos">Estornos</ToggleButton>
          </ToggleButtonGroup>
          {pessoas.length > 1 && (
            <TextField select size="small" label="Pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)}>
              <MenuItem value="">Todas</MenuItem>
              {pessoas.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>
      </Box>

      {filtradas.length === 0 ? (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {todas.length === 0 ? 'Nenhuma compra nesta fatura.' : 'Nenhuma compra com esses filtros.'}
          </Typography>
          {filtrando && (
            <Button size="small" onClick={limpar} sx={{ mt: 1 }}>
              Limpar filtros
            </Button>
          )}
        </Box>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {visiveis.map((p, i) => (
            <Linha key={`${p.compraId}-${p.numeroParcela}`} parcela={p} primeira={i === 0} />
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

function Linha({ parcela: p, primeira }: Readonly<{ parcela: ParcelaDaFatura; primeira: boolean }>) {
  const estorno = p.valor < 0;
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        px: { xs: 2, md: 2.5 },
        py: 1.5,
        borderTop: primeira ? 0 : 1,
        borderColor: 'divider',
        bgcolor: estorno ? tones.success.bg : undefined,
        '&:hover': { bgcolor: estorno ? tones.success.bg : surface.subtle },
      }}
    >
      <IconBadge tone={estorno ? 'success' : 'brand'} size={36}>
        {estorno ? <UndoOutlinedIcon /> : <ShoppingBagOutlinedIcon />}
      </IconBadge>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography sx={{ fontWeight: 500, fontSize: '0.9375rem', minWidth: 0 }} noWrap title={p.produto}>
            {p.produto}
          </Typography>
          {estorno && (
            <StatusPill tone="success" size="sm">
              Estorno
            </StatusPill>
          )}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
          {p.pessoa} · comprado em {formatDateBR(p.dataCompra)}
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'right', flexShrink: 0, minWidth: 96 }}>
        <Typography sx={{ fontWeight: 600, fontSize: '0.9375rem', color: estorno ? tones.success.fg : undefined }}>
          {formatCurrency(p.valor)}
        </Typography>
        {p.numeroParcelas > 1 ? (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
            <LinearProgress
              variant="determinate"
              value={(p.numeroParcela / p.numeroParcelas) * 100}
              aria-label={`Parcela ${p.numeroParcela} de ${p.numeroParcelas}`}
              sx={{ width: 40, height: 4, borderRadius: 2 }}
            />
            <Typography variant="caption" color="text.secondary">
              {p.numeroParcela}/{p.numeroParcelas}
            </Typography>
          </Stack>
        ) : (
          <Typography variant="caption" color="text.secondary">
            à vista
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
