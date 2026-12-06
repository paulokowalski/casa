import { Box, Skeleton, Typography, Stack } from '@mui/material';
import { Tijolo } from './Tijolo';

interface CarregandoProps {
  linhas?: number;
  mensagem?: string;
  compacto?: boolean;
}

export function Carregando({ linhas = 3, mensagem, compacto }: Readonly<CarregandoProps>) {
  if (compacto)
    return (
      <Stack
        role="status"
        aria-label={mensagem ?? 'Carregando'}
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', justifyContent: 'center', py: 3 }}
      >
        <Tijolo humor="pensando" tamanho={44} decorativo />
        <Typography variant="body2" color="text.secondary">
          {mensagem ?? 'Carregando…'}
        </Typography>
      </Stack>
    );
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }} aria-busy="true" role="status" aria-label={mensagem ?? 'Carregando'}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Tijolo humor="pensando" tamanho={56} decorativo />
        <Box sx={{ flex: 1, display: 'grid', gap: 1 }}>
          <Skeleton variant="rounded" height={14} width="40%" />
          <Skeleton variant="rounded" height={28} />
        </Box>
      </Stack>
      {Array.from({ length: Math.max(0, linhas - 1) }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={i === 0 ? 96 : 56} />
      ))}
    </Box>
  );
}
