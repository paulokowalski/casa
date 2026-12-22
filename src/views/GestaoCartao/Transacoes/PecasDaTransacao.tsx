import { Box, Stack, Typography } from '@mui/material';
import { nomeSemMarcacao } from '../../../lib/financas/parcelas';
import { selosDaParcela, temParcelas } from '../../../lib/financas/transacoes';
import { alvoDeToque, palette, tones } from '../../../styles/tokens';
import type { Parcela } from '../../../types/financas';
import { capitalize } from '../../../utils/format';
import { StatusPill } from '../../../components/ui/StatusPill';

const ESTILO_DO_LINK = {
  p: 0,
  border: 0,
  bgcolor: 'transparent',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  textDecoration: 'underline',
  textDecorationColor: palette.gray[300],
  textUnderlineOffset: 3,
  '&:hover': { textDecorationColor: 'currentColor' },
  position: 'relative',
  '@media (pointer: coarse)': {
    '&::after': {
      content: '""',
      position: 'absolute',
      insetInline: 0,
      top: '50%',
      height: `max(100%, ${alvoDeToque}px)`,
      transform: 'translateY(-50%)',
    },
  },
} as const;

interface NomeCompraProps {
  p: Parcela;
  onAbrir: (p: Parcela) => void;
  sx?: Record<string, unknown>;
}

export function NomeCompra({ p, onAbrir, sx }: Readonly<NomeCompraProps>) {
  const nome = capitalize(nomeSemMarcacao(p.nomeCompra));
  if (!temParcelas(p)) return <Typography sx={sx}>{nome}</Typography>;
  return (
    <Typography
      component="button"
      type="button"
      onClick={() => onAbrir(p)}
      title="Ver todas as parcelas"
      sx={{ ...sx, ...ESTILO_DO_LINK }}
    >
      {nome}
    </Typography>
  );
}

export function ProgressoParcela({ p }: Readonly<{ p: Parcela }>) {
  const ultima = p.numeroParcela === p.numeroTotalParcela;
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <span>
        {p.numeroParcela}/{p.numeroTotalParcela}
      </span>
      {p.numeroTotalParcela > 1 && (
        <Box
          sx={{ width: 48, height: 6, borderRadius: 99, bgcolor: palette.gray[100], overflow: 'hidden' }}
          aria-hidden="true"
        >
          <Box
            sx={{
              width: `${(p.numeroParcela / p.numeroTotalParcela) * 100}%`,
              height: '100%',
              bgcolor: ultima ? tones.success.solid : tones.warning.solid,
            }}
          />
        </Box>
      )}
    </Stack>
  );
}

export function Selos({ p, recorrente }: Readonly<{ p: Parcela; recorrente: boolean }>) {
  return (
    <>
      {selosDaParcela(p, recorrente).map((selo) => (
        <StatusPill key={selo.texto} tone={selo.tom} size="sm">
          {selo.texto}
        </StatusPill>
      ))}
    </>
  );
}
