import type { ReactNode } from 'react';
import { Box, LinearProgress, Stack } from '@mui/material';
import type { Tone } from '../../styles/tokens';

const corBarra: Record<Tone, 'success' | 'warning' | 'error' | 'primary' | 'inherit'> = {
  success: 'success',
  warning: 'warning',
  error: 'error',
  brand: 'primary',
  info: 'primary',
  violet: 'primary',
  neutral: 'inherit',
};

export function Barra({ valor, tom }: Readonly<{ valor: number; tom: Tone }>) {
  return (
    <LinearProgress
      variant="determinate"
      value={Math.max(0, Math.min(100, valor))}
      color={corBarra[tom]}
      sx={{ height: 6, borderRadius: 999, bgcolor: 'grey.100' }}
    />
  );
}

export function Linha({
  rotulo,
  valor,
  children,
}: Readonly<{ rotulo: ReactNode; valor: ReactNode; children?: ReactNode }>) {
  return (
    <Stack spacing={0.5}>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', fontSize: '0.8125rem' }}>
        <Box
          component="span"
          sx={{ color: 'text.secondary', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {rotulo}
        </Box>
        <Box component="span" sx={{ fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {valor}
        </Box>
      </Stack>
      {children}
    </Stack>
  );
}
