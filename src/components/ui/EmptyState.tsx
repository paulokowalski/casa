import type { ReactNode } from 'react';
import { Typography, Stack } from '@mui/material';
import { animacao } from '../../styles/tokens';
import { Tijolo, type Humor } from './Tijolo';

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
  compact?: boolean;
  humor?: Humor;
  semMascote?: boolean;
}

export function EmptyState({ message, action, compact, humor = 'dormindo', semMascote }: Readonly<EmptyStateProps>) {
  return (
    <Stack
      spacing={1.5}
      sx={{ py: compact ? 2 : 4, px: 2, textAlign: 'center', alignItems: 'center', animation: animacao.entrada }}
    >
      {!semMascote && <Tijolo humor={humor} tamanho={compact ? 48 : 76} decorativo />}
      <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 420 }}>
        {message}
      </Typography>
      {action}
    </Stack>
  );
}
