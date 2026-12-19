import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import { IconBadge } from '../../../components/ui/IconBadge';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { ParcelaDaFatura } from '../../../types/cartoes';
import { surface, tones } from '../../../styles/tokens';
import { formatCurrency, formatDateBR } from '../../../utils/format';

export function LinhaDaCompra({ parcela: p, primeira }: Readonly<{ parcela: ParcelaDaFatura; primeira: boolean }>) {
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
