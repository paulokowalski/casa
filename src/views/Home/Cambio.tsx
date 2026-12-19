import { useState } from 'react';
import { Box, Button, InputAdornment, Skeleton, TextField, Typography, Stack } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { TrendPill } from '../../components/ui/StatusPill';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Grade } from '../../components/ui/Grade';
import { palette } from '../../styles/tokens';
import { formatCurrency, parseCurrency } from '../../utils/format';
import { TARIFA_PADRAO, type Cambio, type DadosDoPainel } from './useDashboardData';
import { quatroCasas } from './formatos';

export function Tarifa({ tarifa, setTarifa }: Readonly<{ tarifa: number; setTarifa: (v: number) => void }>) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');

  if (!editando) {
    return (
      <Dica title="Valor pago por kWh na conta de luz (vale em todos os seus aparelhos)" describeChild>
        <Button
          size="small"
          variant="text"
          onClick={() => {
            setTexto(tarifa.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
            setEditando(true);
          }}
          endIcon={<EditOutlinedIcon sx={{ fontSize: '14px !important' }} />}
          sx={{ minHeight: 28, px: 0.5, color: 'text.secondary', fontWeight: 500, fontSize: '0.8125rem' }}
        >
          tarifa {formatCurrency(tarifa)}
          {tarifa === TARIFA_PADRAO ? ' (estimada)' : ''}
        </Button>
      </Dica>
    );
  }

  const salvar = () => {
    const v = parseCurrency(texto);
    if (v > 0) setTarifa(v);
    setEditando(false);
  };
  return (
    <TextField
      size="small"
      autoFocus
      label="Tarifa por kWh"
      value={texto}
      onChange={(e) => setTexto(e.target.value.replace(/[^\d,]/g, ''))}
      onBlur={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') salvar();
        if (e.key === 'Escape') setEditando(false);
      }}
      slotProps={{
        htmlInput: { inputMode: 'decimal' },
        input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
      }}
      sx={{ maxWidth: 170 }}
    />
  );
}

export function LinhaCambio({ c }: Readonly<{ c: Cambio }>) {
  const faixa = c.maximo - c.minimo;
  const pos = faixa > 0 ? Math.min(100, Math.max(0, ((c.valor - c.minimo) / faixa) * 100)) : 50;
  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25, flexWrap: 'wrap' }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 100 }}>
          {c.codigo === 'USD' ? 'Dólar (USD)' : 'Euro (EUR)'}
        </Typography>
        <Typography sx={{ fontSize: '1.125rem', fontWeight: 600 }}>R$ {quatroCasas(c.valor)}</Typography>
        <TrendPill value={c.variacao / 100} positiveIsGood={false} />
      </Stack>
      <Box
        role="img"
        aria-label={`Cotação entre a mínima de R$ ${quatroCasas(c.minimo)} e a máxima de R$ ${quatroCasas(c.maximo)}`}
        sx={{ position: 'relative', height: 6, borderRadius: 99, bgcolor: palette.gray[100] }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: `calc(${pos}% - 2px)`,
            top: -5,
            width: 4,
            height: 16,
            borderRadius: 1,
            bgcolor: palette.brand[600],
          }}
        />
      </Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75 }}>
        <Typography variant="caption">mín R$ {quatroCasas(c.minimo)}</Typography>
        <Typography variant="caption">máx R$ {quatroCasas(c.maximo)}</Typography>
      </Stack>
    </Box>
  );
}

export function CambioHoje({
  cambios,
  status,
}: Readonly<{ cambios: DadosDoPainel['cambios']; status: DadosDoPainel['cambioStatus'] }>) {
  return (
    <SectionCard title="Câmbio hoje" subtitle="Cotação atual entre a mínima e a máxima do dia">
      {status === 'loading' ? (
        <Skeleton variant="rounded" height={90} />
      ) : status === 'erro' ? (
        <EmptyState message="Não foi possível carregar as cotações." compact />
      ) : (
        <Grade colunas={{ xs: 1, md: 2 }} sx={{ gap: { xs: 2.5, md: 5 } }}>
          {cambios.dolar && <LinhaCambio c={cambios.dolar} />}
          {cambios.euro && <LinhaCambio c={cambios.euro} />}
        </Grade>
      )}
    </SectionCard>
  );
}
