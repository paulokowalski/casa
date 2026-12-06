import { Paper, Stack, Typography } from '@mui/material';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import { IconBadge } from '../../../components/ui/IconBadge';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { tones } from '../../../styles/tokens';
import { formatCurrency } from '../../../utils/format';
import { somarValores } from './apoio';

/** Soma dos estornos (parcelas com valor negativo) da fatura selecionada; já estão descontados do valor da fatura. */
export function Estornos({ fatura }: Readonly<{ fatura: FaturaDoCartao | undefined }>) {
  const t = tones.success;
  const estornos = (fatura?.parcelas ?? []).filter((p) => p.valor < 0);
  const total = somarValores(estornos);
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Estornos da fatura"
      sx={{ borderRadius: 4, p: { xs: 2, md: 2.5 }, bgcolor: t.bg, borderColor: t.border }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <IconBadge tone="success" size={28}>
          <UndoOutlinedIcon />
        </IconBadge>
        <Typography variant="subtitle2" component="h3">
          Estornos
        </Typography>
      </Stack>
      <Typography
        aria-label="Total de estornos"
        sx={{
          mt: 1,
          color: t.fg,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          fontSize: { xs: '1.75rem', md: '2rem' },
          lineHeight: 1.15,
        }}
      >
        {formatCurrency(Math.abs(total))}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {estornos.length === 0
          ? 'Nenhum estorno neste mês'
          : `${estornos.length} ${estornos.length === 1 ? 'estorno' : 'estornos'} · já descontado${estornos.length === 1 ? '' : 's'} da fatura`}
      </Typography>
    </Paper>
  );
}
